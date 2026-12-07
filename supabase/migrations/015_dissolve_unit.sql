-- 015: dissolve_unit(target_unit_id, confirm_name). Idempotent. Run in the Supabase SQL Editor.
-- Permanently deletes a unit and everything scoped to it, in one transaction:
-- programs (cascades rsvps, attendances, check-in codes and submissions), circulars,
-- unit_updates, reward_redemptions, reward_items, points_log, badges, unit_members, then the unit.
-- Caller must be an admin of the unit and must pass the exact unit name (case-sensitive).
-- Members are removed from the unit, so the one-unit-per-user rule no longer blocks them from joining another.
-- B2 images are deleted by api/dissolve-unit.ts (the B2 key needs listFiles and deleteFiles).

create or replace function public.dissolve_unit(target_unit_id uuid, confirm_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if auth.uid() is null then
    raise exception 'not_unit_admin';
  end if;

  select name into v_name from public.units where id = target_unit_id;
  if not found then
    raise exception 'unit_not_found';
  end if;

  if not public.is_unit_admin(target_unit_id) then
    raise exception 'not_unit_admin';
  end if;

  if confirm_name is null or confirm_name <> v_name then
    raise exception 'name_mismatch';
  end if;

  -- Children first. Several of these would cascade anyway, but explicit deletes keep the intent clear
  -- and make points_log go even though programs.id is "on delete set null" there.
  delete from public.reward_redemptions where unit_id = target_unit_id;
  delete from public.reward_items where unit_id = target_unit_id;
  delete from public.points_log where unit_id = target_unit_id;
  delete from public.badges where unit_id = target_unit_id;
  delete from public.circulars where unit_id = target_unit_id;
  delete from public.unit_updates where unit_id = target_unit_id;
  delete from public.programs where unit_id = target_unit_id;
  delete from public.unit_members where unit_id = target_unit_id;
  delete from public.units_slug_renamed_005 where unit_id = target_unit_id;
  delete from public.units where id = target_unit_id;
end;
$$;

revoke all on function public.dissolve_unit(uuid, text) from public;
grant execute on function public.dissolve_unit(uuid, text) to authenticated;
