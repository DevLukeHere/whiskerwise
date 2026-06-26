-- WhiskerWise — initial schema
-- Splitwise-style expense splitting with recurring payments.
-- Money is stored as INTEGER cents (never float). RLS on every table.
-- Paste into Supabase SQL editor (runs as postgres), or apply via `supabase db push`.

create extension if not exists pgcrypto; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- profiles  (mirrors auth.users; Supabase auth owns identity)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url   text,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) > 0),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- group_members
-- ---------------------------------------------------------------------------
create table public.group_members (
  group_id  uuid not null references public.groups (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- ---------------------------------------------------------------------------
-- recurring_expenses  (template/rule; pg_cron materializes real expenses)
-- ---------------------------------------------------------------------------
create table public.recurring_expenses (
  id                   uuid primary key default gen_random_uuid(),
  group_id             uuid not null references public.groups (id) on delete cascade,
  payer_id             uuid not null references auth.users (id) on delete cascade,
  amount_cents         integer not null check (amount_cents > 0),
  currency             text not null default 'USD' check (length(currency) = 3),
  description          text,
  split_type           text not null default 'equal' check (split_type in ('equal', 'exact')),
  frequency            text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  interval_count       integer not null default 1 check (interval_count > 0),
  start_date           date not null,
  next_occurrence_date date not null,
  end_date             date,
  is_active            boolean not null default true,
  created_by           uuid not null references auth.users (id) on delete cascade,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- split template per member. owed_cents required for 'exact', ignored for 'equal'
-- (equal is computed evenly across these members at generation time).
create table public.recurring_expense_splits (
  recurring_expense_id uuid not null references public.recurring_expenses (id) on delete cascade,
  user_id              uuid not null references auth.users (id) on delete cascade,
  owed_cents           integer check (owed_cents is null or owed_cents >= 0),
  primary key (recurring_expense_id, user_id)
);

-- ---------------------------------------------------------------------------
-- expenses  (concrete; may originate from a recurring rule)
-- ---------------------------------------------------------------------------
create table public.expenses (
  id                   uuid primary key default gen_random_uuid(),
  group_id             uuid not null references public.groups (id) on delete cascade,
  payer_id             uuid not null references auth.users (id) on delete cascade,
  amount_cents         integer not null check (amount_cents > 0),
  currency             text not null default 'USD' check (length(currency) = 3),
  description          text,
  split_type           text not null default 'equal' check (split_type in ('equal', 'exact')),
  recurring_expense_id uuid references public.recurring_expenses (id) on delete set null,
  incurred_on          date not null default current_date,
  created_by           uuid not null references auth.users (id) on delete cascade,
  created_at           timestamptz not null default now()
);
create index expenses_group_id_idx on public.expenses (group_id);

-- who owes what on a given expense. Sum(owed_cents) must equal expense.amount_cents
-- (enforced by the app / generation fn; not a DB constraint due to insert ordering).
create table public.expense_splits (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  owed_cents integer not null check (owed_cents >= 0),
  primary key (expense_id, user_id)
);

-- ---------------------------------------------------------------------------
-- settlements  (a payment from one member to another to clear debt)
-- ---------------------------------------------------------------------------
create table public.settlements (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups (id) on delete cascade,
  from_user    uuid not null references auth.users (id) on delete cascade,
  to_user      uuid not null references auth.users (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  note         text,
  settled_at   timestamptz not null default now(),
  created_by   uuid not null references auth.users (id) on delete cascade,
  check (from_user <> to_user)
);
create index settlements_group_id_idx on public.settlements (group_id);

-- ===========================================================================
-- Helper functions (SECURITY DEFINER → bypass RLS to avoid policy recursion)
-- ===========================================================================
create or replace function public.is_group_member(gid uuid, uid uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.group_members gm where gm.group_id = gid and gm.user_id = uid
  );
$$;

create or replace function public.is_group_owner(gid uuid, uid uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = gid and gm.user_id = uid and gm.role = 'owner'
  );
$$;

-- ===========================================================================
-- Triggers: auto-create profile on signup, auto-add group creator as owner
-- ===========================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.handle_new_group()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger on_group_created
after insert on public.groups
for each row execute function public.handle_new_group();

-- ===========================================================================
-- Recurring generation: materialize due expenses, advance the schedule.
-- Catches up if the job missed days. Scheduled nightly via pg_cron below.
-- ===========================================================================
create or replace function public.generate_due_recurring()
returns integer language plpgsql security definer set search_path = public as $$
declare
  r            public.recurring_expenses%rowtype;
  new_expense  uuid;
  member_count integer;
  base_cents   integer;
  remainder    integer;
  generated    integer := 0;
begin
  for r in
    select * from public.recurring_expenses
    where is_active and next_occurrence_date <= current_date
  loop
    -- catch up one occurrence at a time until we reach the future or the end_date
    while r.next_occurrence_date <= current_date
      and (r.end_date is null or r.next_occurrence_date <= r.end_date)
    loop
      insert into public.expenses
        (group_id, payer_id, amount_cents, currency, description, split_type,
         recurring_expense_id, incurred_on, created_by)
      values
        (r.group_id, r.payer_id, r.amount_cents, r.currency, r.description, r.split_type,
         r.id, r.next_occurrence_date, r.created_by)
      returning id into new_expense;

      if r.split_type = 'exact' then
        insert into public.expense_splits (expense_id, user_id, owed_cents)
        select new_expense, res.user_id, coalesce(res.owed_cents, 0)
        from public.recurring_expense_splits res
        where res.recurring_expense_id = r.id;
      else
        -- equal split: distribute evenly, give the leftover cents to the first members
        select count(*) into member_count
        from public.recurring_expense_splits where recurring_expense_id = r.id;

        if member_count > 0 then
          base_cents := r.amount_cents / member_count;
          remainder  := r.amount_cents - base_cents * member_count;
          insert into public.expense_splits (expense_id, user_id, owed_cents)
          select new_expense, m.user_id,
                 base_cents + case when m.rn <= remainder then 1 else 0 end
          from (
            select user_id, row_number() over (order by user_id) as rn
            from public.recurring_expense_splits where recurring_expense_id = r.id
          ) m;
        end if;
      end if;

      generated := generated + 1;
      r.next_occurrence_date := (r.next_occurrence_date
        + (r.interval_count || ' ' || r.frequency)::interval)::date;
    end loop;

    update public.recurring_expenses
      set next_occurrence_date = r.next_occurrence_date,
          is_active = (r.end_date is null or r.next_occurrence_date <= r.end_date),
          updated_at = now()
      where id = r.id;
  end loop;

  return generated;
end;
$$;

-- ===========================================================================
-- Row-Level Security
-- ===========================================================================
alter table public.profiles               enable row level security;
alter table public.groups                 enable row level security;
alter table public.group_members          enable row level security;
alter table public.recurring_expenses      enable row level security;
alter table public.recurring_expense_splits enable row level security;
alter table public.expenses                enable row level security;
alter table public.expense_splits          enable row level security;
alter table public.settlements             enable row level security;

-- profiles: any authenticated user can read names/avatars; you edit only your own.
create policy "profiles readable by authenticated" on public.profiles
  for select to authenticated using (true);
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- groups
create policy "members read their groups" on public.groups
  for select to authenticated using (public.is_group_member(id, auth.uid()));
create policy "create group as self" on public.groups
  for insert to authenticated with check (created_by = auth.uid());
create policy "owner updates group" on public.groups
  for update to authenticated using (public.is_group_owner(id, auth.uid()));
create policy "owner deletes group" on public.groups
  for delete to authenticated using (public.is_group_owner(id, auth.uid()));

-- group_members
create policy "members read membership" on public.group_members
  for select to authenticated using (public.is_group_member(group_id, auth.uid()));
create policy "owner adds members, or self joins" on public.group_members
  for insert to authenticated
  with check (public.is_group_owner(group_id, auth.uid()) or user_id = auth.uid());
create policy "owner or self removes membership" on public.group_members
  for delete to authenticated
  using (public.is_group_owner(group_id, auth.uid()) or user_id = auth.uid());

-- expenses
create policy "members read expenses" on public.expenses
  for select to authenticated using (public.is_group_member(group_id, auth.uid()));
create policy "members add expenses" on public.expenses
  for insert to authenticated
  with check (public.is_group_member(group_id, auth.uid()) and created_by = auth.uid());
create policy "author updates expense" on public.expenses
  for update to authenticated
  using (created_by = auth.uid() or public.is_group_owner(group_id, auth.uid()));
create policy "author deletes expense" on public.expenses
  for delete to authenticated
  using (created_by = auth.uid() or public.is_group_owner(group_id, auth.uid()));

-- expense_splits (gated through the parent expense)
create policy "members read splits" on public.expense_splits
  for select to authenticated using (
    exists (select 1 from public.expenses e
            where e.id = expense_id and public.is_group_member(e.group_id, auth.uid()))
  );
create policy "expense author writes splits" on public.expense_splits
  for all to authenticated
  using (
    exists (select 1 from public.expenses e where e.id = expense_id and e.created_by = auth.uid())
  )
  with check (
    exists (select 1 from public.expenses e where e.id = expense_id and e.created_by = auth.uid())
  );

-- recurring_expenses
create policy "members read recurring" on public.recurring_expenses
  for select to authenticated using (public.is_group_member(group_id, auth.uid()));
create policy "members add recurring" on public.recurring_expenses
  for insert to authenticated
  with check (public.is_group_member(group_id, auth.uid()) and created_by = auth.uid());
create policy "author updates recurring" on public.recurring_expenses
  for update to authenticated
  using (created_by = auth.uid() or public.is_group_owner(group_id, auth.uid()));
create policy "author deletes recurring" on public.recurring_expenses
  for delete to authenticated
  using (created_by = auth.uid() or public.is_group_owner(group_id, auth.uid()));

-- recurring_expense_splits (gated through the parent recurring rule)
create policy "members read recurring splits" on public.recurring_expense_splits
  for select to authenticated using (
    exists (select 1 from public.recurring_expenses re
            where re.id = recurring_expense_id and public.is_group_member(re.group_id, auth.uid()))
  );
create policy "recurring author writes splits" on public.recurring_expense_splits
  for all to authenticated
  using (
    exists (select 1 from public.recurring_expenses re
            where re.id = recurring_expense_id and re.created_by = auth.uid())
  )
  with check (
    exists (select 1 from public.recurring_expenses re
            where re.id = recurring_expense_id and re.created_by = auth.uid())
  );

-- settlements
create policy "members read settlements" on public.settlements
  for select to authenticated using (public.is_group_member(group_id, auth.uid()));
create policy "members add settlements" on public.settlements
  for insert to authenticated
  with check (public.is_group_member(group_id, auth.uid()) and created_by = auth.uid());
create policy "author deletes settlement" on public.settlements
  for delete to authenticated using (created_by = auth.uid());

-- ===========================================================================
-- Schedule recurring generation (pg_cron). Runs 03:00 UTC daily.
-- NOTE: enable pg_cron first (Dashboard → Database → Extensions, or below).
-- Re-running this file? unschedule first: select cron.unschedule('generate-recurring-expenses');
-- ===========================================================================
create extension if not exists pg_cron;

select cron.schedule(
  'generate-recurring-expenses',
  '0 3 * * *',
  $$ select public.generate_due_recurring(); $$
);
