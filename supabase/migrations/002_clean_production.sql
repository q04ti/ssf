-- SSF Unit Hub: Remove all demo/seed data and enable direct live unit creation
-- Run this in Supabase Dashboard -> SQL Editor on the live project.

-- 1. Wipe all demo/seed tables cleanly (respecting foreign key order)
delete from public.checkin_submissions;
delete from public.checkin_codes;
delete from public.attendances;
delete from public.points_log;
delete from public.badges;
delete from public.program_rsvps;
delete from public.unit_updates;
delete from public.circulars;
delete from public.programs;
delete from public.unit_members;
delete from public.units;
delete from public.profiles;
delete from auth.users;

-- 2. Allow real signed-up users to create units that go live immediately
alter table public.units
  alter column status set default 'approved';

drop policy if exists "units_insert_authenticated" on public.units;
create policy "units_insert_authenticated" on public.units
  for insert with check (
    auth.uid() = created_by
    and status in ('approved', 'pending')
  );
