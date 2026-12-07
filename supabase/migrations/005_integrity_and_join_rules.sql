-- SSF Unit Hub: data integrity and join rules (M2, M6, M7, M12)
-- Run in Supabase Dashboard -> SQL Editor (after 001..004). Safe to re-run.
-- The client already enforces these rules; this migration enforces them in the database.

-- ============================================================================
-- M12: points must be positive. Remove existing violating rows first.
-- ============================================================================
delete from public.points_log where points <= 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'points_log_points_positive' and conrelid = 'public.points_log'::regclass
  ) then
    alter table public.points_log
      add constraint points_log_points_positive check (points > 0);
  end if;
end $$;

-- ============================================================================
-- M6: reserved slugs. Rename existing units that use one, then add the check.
-- ============================================================================
update public.units
set slug = slug || '-unit'
where slug in (
  'admin', 'api', 'auth', 'certificate', 'create-unit', 'dashboard',
  'login', 'logout', 'signup', 'units', 'u'
)
and not exists (
  select 1 from public.units other where other.slug = units.slug || '-unit'
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'units_slug_not_reserved' and conrelid = 'public.units'::regclass
  ) then
    alter table public.units
      add constraint units_slug_not_reserved check (
        slug not in (
          'admin', 'api', 'auth', 'certificate', 'create-unit', 'dashboard',
          'login', 'logout', 'signup', 'units', 'u'
        )
      );
  end if;
end $$;

-- ============================================================================
-- M7: join requests may only target approved units.
-- (Replaces the policy from 003; get_unit_status is defined in 004.)
-- ============================================================================
drop policy if exists "unit_members_insert_self_request" on public.unit_members;
create policy "unit_members_insert_self_request" on public.unit_members
  for insert with check (
    auth.uid() = user_id
    and role = 'member'
    and status = 'pending'
    and public.get_unit_status(unit_id) = 'approved'
    and not public.user_has_unit(auth.uid())
  );

-- ============================================================================
-- M2: tidy duplicate check-in codes left by concurrent generation. No unique
-- index is added: the client inserts the new code first and then deletes the
-- others, which a unique index on program_id would block.
-- ============================================================================
delete from public.checkin_codes c
using public.checkin_codes newer
where c.program_id = newer.program_id
  and (c.created_at, c.id) < (newer.created_at, newer.id);
