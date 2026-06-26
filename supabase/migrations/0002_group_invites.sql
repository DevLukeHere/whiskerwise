-- WhiskerWise — group invite links
-- Owner generates a shareable token; invitees join via that token only.
-- Also CLOSES a hole in 0001: open self-join into any group is removed.
-- Apply AFTER 0001 (SQL editor, or `supabase db push`).

-- ---------------------------------------------------------------------------
-- group_invites
-- ---------------------------------------------------------------------------
create table public.group_invites (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  token      text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz,                              -- null = never expires
  max_uses   integer check (max_uses is null or max_uses > 0), -- null = unlimited
  uses       integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create index group_invites_token_idx on public.group_invites (token);

alter table public.group_invites enable row level security;

-- only the group owner can see / create / revoke invite links (tokens stay private).
-- invitees never SELECT this table — they call join_group_with_token() with the token string.
create policy "owner reads invites" on public.group_invites
  for select to authenticated using (public.is_group_owner(group_id, auth.uid()));
create policy "owner creates invites" on public.group_invites
  for insert to authenticated
  with check (public.is_group_owner(group_id, auth.uid()) and created_by = auth.uid());
create policy "owner updates invites" on public.group_invites
  for update to authenticated using (public.is_group_owner(group_id, auth.uid()));
create policy "owner deletes invites" on public.group_invites
  for delete to authenticated using (public.is_group_owner(group_id, auth.uid()));

-- ---------------------------------------------------------------------------
-- Close the open self-join hole from 0001: members are added by the owner,
-- or join via a valid invite token (through the SECURITY DEFINER fn below).
-- ---------------------------------------------------------------------------
drop policy "owner adds members, or self joins" on public.group_members;

create policy "owner adds members" on public.group_members
  for insert to authenticated
  with check (public.is_group_owner(group_id, auth.uid()));

-- ---------------------------------------------------------------------------
-- Join via token. SECURITY DEFINER → bypasses RLS to add the caller as a member
-- only when the token is valid (active, unexpired, under max_uses).
-- App calls: supabase.rpc('join_group_with_token', { p_token })
-- ---------------------------------------------------------------------------
create or replace function public.join_group_with_token(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv public.group_invites%rowtype;
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'must be authenticated to join';
  end if;

  select * into inv from public.group_invites
  where token = p_token
    and is_active
    and (expires_at is null or expires_at > now())
    and (max_uses is null or uses < max_uses)
  for update;

  if not found then
    raise exception 'invalid or expired invite';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (inv.group_id, uid, 'member')
  on conflict (group_id, user_id) do nothing;

  update public.group_invites set uses = uses + 1 where id = inv.id;

  return inv.group_id;
end;
$$;

revoke execute on function public.join_group_with_token(text) from public, anon;
grant execute on function public.join_group_with_token(text) to authenticated;
