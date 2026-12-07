-- SSF Unit Hub: allow unit admins to edit posted unit updates
-- Run in Supabase Dashboard -> SQL Editor, after 001..006. Safe to re-run.
-- 001 only defined select, insert and delete policies on unit_updates, so
-- editing a posted update was rejected by row level security.
-- Deleting already works through unit_updates_delete_unit_admin.

drop policy if exists "unit_updates_update_unit_admin" on public.unit_updates;
create policy "unit_updates_update_unit_admin" on public.unit_updates
  for update
  using (public.is_unit_admin(unit_id))
  with check (public.is_unit_admin(unit_id));
