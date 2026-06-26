-- WhiskerWise — let a group creator read their group immediately.
-- Apply AFTER 0001–0003.
--
-- Why: supabase-js `.insert().select()` (Prefer: return=representation) does
-- INSERT ... RETURNING, which re-checks the SELECT policy on the new row.
-- Group membership is added by the on_group_created AFTER trigger in the SAME
-- statement, so is_group_member() isn't visible to the RETURNING check yet and
-- the insert returns 42501. Allowing the creator to see the group directly
-- removes that timing dependency (they're also added as owner by the trigger).

drop policy "members read their groups" on public.groups;

create policy "members read their groups" on public.groups
  for select to authenticated
  using (created_by = auth.uid() or public.is_group_member(id, auth.uid()));
