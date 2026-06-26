-- WhiskerWise — table grants + lock down internal function.
-- Apply AFTER 0001 and 0002 (SQL editor, or `supabase db push`).
--
-- Why: tables created via the SQL editor did not inherit the default privileges
-- for the API roles, so even basic access returned 42501 (permission denied).
-- Grant the `authenticated` role explicitly. RLS still gates which ROWS are
-- visible/writable. `anon` stays locked out — the app requires login and every
-- policy targets `authenticated`.

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- apply to tables created later in this schema as well
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- generate_due_recurring() is for the pg_cron job only (runs as its owner).
-- It was executable by clients (anon could trigger it) — revoke that.
revoke execute on function public.generate_due_recurring() from public, anon, authenticated;
