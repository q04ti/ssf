-- SSF Unit Hub: Fix core workflow & authorization bugs (Bugs 2, 3, 5)
-- Run in Supabase Dashboard -> SQL Editor (after 001, 002, 003)

-- ============================================================================
-- BUG 2: Allow creators of rejected units to edit & resubmit cleanly
-- ============================================================================

create or replace function public.get_unit_status(target_unit_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select status from public.units where id = target_unit_id;
$$;

create or replace function public.user_has_other_unit(
  exclude_unit_id uuid,
  check_user uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where user_id = check_user
      and (exclude_unit_id is null or unit_id <> exclude_unit_id)
      and status in ('pending', 'approved')
  )
  or exists (
    select 1 from public.units
    where created_by = check_user
      and (exclude_unit_id is null or id <> exclude_unit_id)
      and status in ('pending', 'approved', 'suspended')
  );
$$;

drop policy if exists "units_update_unit_admin_or_platform_admin" on public.units;
create policy "units_update_unit_admin_or_platform_admin" on public.units
  for update using (
    public.is_unit_admin(id)
    or public.is_platform_admin()
    or (created_by = auth.uid() and status = 'rejected')
  )
  with check (
    public.is_platform_admin()
    or (
      public.is_unit_admin(id)
      and status = public.get_unit_status(units.id)
    )
    or (
      created_by = auth.uid()
      and status = 'pending'
      and not public.user_has_other_unit(units.id, auth.uid())
    )
  );

-- ============================================================================
-- BUG 3: Only approved members of the unit can RSVP, check in, or get points;
--        NEVER auto-create memberships from attendance
-- ============================================================================

create or replace function public.handle_attendance_award()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unit_id uuid;
  v_program_title text;
  v_has_rsvp boolean;
  v_attendance_count integer;
begin
  select unit_id, title into v_unit_id, v_program_title
  from public.programs
  where id = new.program_id;

  if v_unit_id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_unit_id, new.user_id) then
    raise exception 'Only approved members of this unit can receive attendance or points';
  end if;

  select exists (
    select 1 from public.program_rsvps
    where program_id = new.program_id
      and user_id = new.user_id
      and status = 'going'
  ) into v_has_rsvp;

  insert into public.points_log (unit_id, user_id, points, reason, source_type, program_id, awarded_by)
  values (
    v_unit_id,
    new.user_id,
    10,
    'Attended program: ' || v_program_title,
    'attendance',
    new.program_id,
    new.marked_by
  );

  if v_has_rsvp then
    insert into public.points_log (unit_id, user_id, points, reason, source_type, program_id, awarded_by)
    values (
      v_unit_id,
      new.user_id,
      5,
      'RSVP + Attendance bonus: ' || v_program_title,
      'attendance',
      new.program_id,
      new.marked_by
    );
  end if;

  select count(*) into v_attendance_count
  from public.attendances a
  join public.programs p on p.id = a.program_id
  where p.unit_id = v_unit_id and a.user_id = new.user_id;

  if v_attendance_count >= 1 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, 'First Program')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 5 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '5 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 10 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '10 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;
  if v_attendance_count >= 25 then
    insert into public.badges (user_id, unit_id, badge_name)
    values (new.user_id, v_unit_id, '25 Programs')
    on conflict (user_id, unit_id, badge_name) do nothing;
  end if;

  return new;
end;
$$;

create or replace function public.rsvp_to_program(target_program_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prog record;
  v_going_count integer;
  v_user_pts integer;
  v_is_gold boolean;
  v_priority_reserve integer := 0;
  v_existing text;
begin
  if v_uid is null then
    raise exception 'Authentication required to RSVP';
  end if;

  select * into v_prog from public.programs where id = target_program_id;
  if v_prog.id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_prog.unit_id, v_uid) then
    raise exception 'Only approved members of this unit can RSVP';
  end if;

  select status into v_existing
  from public.program_rsvps
  where program_id = target_program_id and user_id = v_uid;

  if v_existing = 'going' then
    update public.program_rsvps
    set status = 'cancelled'
    where program_id = target_program_id and user_id = v_uid;
    return jsonb_build_object('status', 'cancelled');
  end if;

  if v_prog.max_seats is not null then
    select count(*)::integer into v_going_count
    from public.program_rsvps
    where program_id = target_program_id and status = 'going';

    select coalesce(sum(points), 0)::integer into v_user_pts
    from public.points_log
    where unit_id = v_prog.unit_id and user_id = v_uid;

    v_is_gold := v_user_pts >= 300;
    if v_prog.max_seats >= 5 then
      v_priority_reserve := greatest(1, floor(v_prog.max_seats * 0.2)::integer);
    end if;

    if v_going_count >= v_prog.max_seats then
      raise exception 'Program is full';
    end if;

    if not v_is_gold and v_going_count >= (v_prog.max_seats - v_priority_reserve) then
      raise exception 'Remaining seats are reserved for Gold priority members';
    end if;
  end if;

  insert into public.program_rsvps (program_id, user_id, status)
  values (target_program_id, v_uid, 'going')
  on conflict (program_id, user_id)
  do update set status = 'going', created_at = now();

  return jsonb_build_object('status', 'going');
end;
$$;

create or replace function public.submit_checkin_code(target_program_id uuid, entered_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_valid boolean;
  v_unit_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select unit_id into v_unit_id from public.programs where id = target_program_id;
  if v_unit_id is null then
    raise exception 'Program not found';
  end if;

  if not public.is_unit_member(v_unit_id, v_uid) then
    raise exception 'Only approved members of this unit can check in';
  end if;

  select exists (
    select 1 from public.checkin_codes cc
    where cc.program_id = target_program_id
      and upper(trim(cc.code)) = upper(trim(entered_code))
      and cc.expires_at > now()
  ) into v_valid;

  if not v_valid then
    raise exception 'Invalid or expired check-in code';
  end if;

  insert into public.checkin_submissions (program_id, user_id, code_entered, status)
  values (target_program_id, v_uid, upper(trim(entered_code)), 'pending')
  on conflict (program_id, user_id)
  do update set code_entered = upper(trim(entered_code)), status = 'pending', submitted_at = now();

  return jsonb_build_object('status', 'pending', 'message', 'Check-in submitted! Awaiting Unit Admin confirmation.');
end;
$$;

create or replace function public.confirm_checkin_submission(submission_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub record;
  v_unit_id uuid;
begin
  select cs.*, p.unit_id into v_sub
  from public.checkin_submissions cs
  join public.programs p on p.id = cs.program_id
  where cs.id = submission_id;

  if v_sub.id is null then
    raise exception 'Check-in submission not found';
  end if;

  v_unit_id := v_sub.unit_id;
  if not public.is_unit_admin(v_unit_id, auth.uid()) then
    raise exception 'Only Unit Admins can confirm attendance';
  end if;

  if not public.is_unit_member(v_unit_id, v_sub.user_id) then
    raise exception 'Only approved members of this unit can receive attendance';
  end if;

  update public.checkin_submissions
  set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
  where id = submission_id;

  insert into public.attendances (program_id, user_id, marked_by)
  values (v_sub.program_id, v_sub.user_id, auth.uid())
  on conflict (program_id, user_id) do nothing;
end;
$$;

drop policy if exists "rsvps_insert_own" on public.program_rsvps;
create policy "rsvps_insert_own" on public.program_rsvps
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.programs p
      where p.id = program_rsvps.program_id
        and public.is_unit_member(p.unit_id, auth.uid())
    )
  );

drop policy if exists "rsvps_update_own" on public.program_rsvps;
create policy "rsvps_update_own" on public.program_rsvps
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.programs p
      where p.id = program_rsvps.program_id
        and public.is_unit_member(p.unit_id, auth.uid())
    )
  );

drop policy if exists "attendances_insert_unit_admin_only" on public.attendances;
create policy "attendances_insert_unit_admin_only" on public.attendances
  for insert with check (
    marked_by = auth.uid()
    and exists (
      select 1 from public.programs p
      where p.id = attendances.program_id
        and public.is_unit_admin(p.unit_id)
        and public.is_unit_member(p.unit_id, attendances.user_id)
    )
  );

drop policy if exists "points_log_insert_unit_admin_only" on public.points_log;
create policy "points_log_insert_unit_admin_only" on public.points_log
  for insert with check (
    awarded_by = auth.uid()
    and public.is_unit_admin(unit_id)
    and public.is_unit_member(unit_id, points_log.user_id)
  );

-- ============================================================================
-- BUG 5: Leave unit, admin remove member, and re-apply after rejection
-- ============================================================================

create or replace function public.leave_unit(target_unit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_mem record;
  v_other_admins integer := 0;
  v_other_members integer := 0;
  v_next_owner uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_mem
  from public.unit_members
  where unit_id = target_unit_id and user_id = v_uid;

  if v_mem.id is null then
    raise exception 'Membership not found';
  end if;

  if v_mem.status in ('pending', 'rejected') then
    delete from public.unit_members where id = v_mem.id;
    return;
  end if;

  if v_mem.role = 'admin' then
    select count(*)::integer into v_other_admins
    from public.unit_members
    where unit_id = target_unit_id
      and role = 'admin'
      and status = 'approved'
      and user_id <> v_uid;

    select count(*)::integer into v_other_members
    from public.unit_members
    where unit_id = target_unit_id
      and status = 'approved'
      and user_id <> v_uid;

    if v_other_admins = 0 and v_other_members > 0 then
      raise exception 'Promote another member to Unit Admin before leaving this unit.';
    end if;

    if v_other_admins > 0 then
      select user_id into v_next_owner
      from public.unit_members
      where unit_id = target_unit_id
        and role = 'admin'
        and status = 'approved'
        and user_id <> v_uid
      limit 1;

      update public.units
      set created_by = v_next_owner
      where id = target_unit_id and created_by = v_uid;
    end if;
  end if;

  delete from public.program_rsvps r
  using public.programs p
  where r.program_id = p.id
    and p.unit_id = target_unit_id
    and r.user_id = v_uid;

  delete from public.unit_members where id = v_mem.id;

  if v_mem.role = 'admin' and v_other_admins = 0 and v_other_members = 0 then
    delete from public.units where id = target_unit_id;
  end if;
end;
$$;

create or replace function public.remove_unit_member(
  target_unit_id uuid,
  target_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_target record;
begin
  if v_uid is null or not public.is_unit_admin(target_unit_id, v_uid) then
    raise exception 'Only Unit Admins can remove members';
  end if;

  select * into v_target
  from public.unit_members
  where id = target_member_id and unit_id = target_unit_id;

  if v_target.id is null then
    raise exception 'Member not found in this unit';
  end if;

  if v_target.user_id = v_uid then
    raise exception 'Use Leave Unit to leave your own membership';
  end if;

  update public.units
  set created_by = v_uid
  where id = target_unit_id and created_by = v_target.user_id;

  delete from public.program_rsvps r
  using public.programs p
  where r.program_id = p.id
    and p.unit_id = target_unit_id
    and r.user_id = v_target.user_id;

  delete from public.unit_members where id = v_target.id;
end;
$$;

