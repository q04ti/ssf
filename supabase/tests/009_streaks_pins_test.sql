-- Manual test for 009. Run in the Supabase SQL Editor AFTER applying 009.
-- One transaction, rolled back at the end. Needs an approved unit with an admin and a member.
-- Output: NOTICE lines starting with PASS or FAIL.
begin;
do $$
declare
  v_unit uuid; v_admin uuid; v_member uuid; v_prog uuid;
  v_u1 uuid; v_u2 uuid; v_n int; v_pinned int;
  v_now timestamptz := timestamptz '2026-12-30 12:00+05:30';  -- Wed, week of 2026-12-28
begin
  select m.unit_id, m.user_id into v_unit, v_admin from unit_members m
   join units u on u.id = m.unit_id
   where m.role='admin' and m.status='approved' and u.status='approved' limit 1;
  select user_id into v_member from unit_members
   where unit_id=v_unit and status='approved' and role='member' limit 1;
  if v_member is null then raise exception 'Need an approved unit with admin and member'; end if;
  delete from points_log where unit_id=v_unit and user_id=v_member;

  -- no activity: 0
  select current_streak into v_n from get_unit_streaks(v_unit, v_now) where user_id=v_member;
  raise notice '% no activity = 0 (got %)', case when v_n=0 then 'PASS' else 'FAIL' end, v_n;

  -- activity in weeks of Dec 7, Dec 14, Dec 21 (IST), then none in Dec 28 week (in progress)
  insert into points_log(unit_id,user_id,points,reason,source_type,awarded_by,created_at) values
   (v_unit,v_member,1,'t','manual',v_admin, timestamptz '2026-12-07 08:00+05:30'),
   (v_unit,v_member,1,'t','manual',v_admin, timestamptz '2026-12-14 00:30+05:30'),  -- Mon 00:30 IST is Sun UTC: must be week of Dec 14
   (v_unit,v_member,1,'t','manual',v_admin, timestamptz '2026-12-22 09:00+05:30');
  select current_streak into v_n from get_unit_streaks(v_unit, v_now) where user_id=v_member;
  raise notice '% 3 weeks, current week empty keeps run = 3 (got %)', case when v_n=3 then 'PASS' else 'FAIL' end, v_n;

  insert into points_log(unit_id,user_id,points,reason,source_type,awarded_by,created_at)
   values (v_unit,v_member,1,'t','manual',v_admin, timestamptz '2026-12-29 10:00+05:30');
  select current_streak into v_n from get_unit_streaks(v_unit, v_now) where user_id=v_member;
  raise notice '% current week active = 4 (got %)', case when v_n=4 then 'PASS' else 'FAIL' end, v_n;

  -- a whole week missed (as_of = week of Jan 11, weeks Jan 4 empty): resets to 0
  select current_streak into v_n from get_unit_streaks(v_unit, timestamptz '2027-01-12 12:00+05:30') where user_id=v_member;
  raise notice '% missed a full week = 0 (got %)', case when v_n=0 then 'PASS' else 'FAIL' end, v_n;

  -- gap in the middle: remove week of Dec 21 activity, run from Dec 28 is 1
  delete from points_log where unit_id=v_unit and user_id=v_member and created_at = timestamptz '2026-12-22 09:00+05:30';
  select current_streak into v_n from get_unit_streaks(v_unit, v_now) where user_id=v_member;
  raise notice '% gap resets run = 1 (got %)', case when v_n=1 then 'PASS' else 'FAIL' end, v_n;

  -- pre-ship activity is ignored
  delete from points_log where unit_id=v_unit and user_id=v_member;
  insert into points_log(unit_id,user_id,points,reason,source_type,awarded_by,created_at)
   values (v_unit,v_member,1,'t','manual',v_admin, timestamptz '2026-11-30 10:00+05:30');
  select current_streak into v_n from get_unit_streaks(v_unit, timestamptz '2026-12-02 12:00+05:30') where user_id=v_member;
  raise notice '% pre-ship activity ignored = 0 (got %)', case when v_n=0 then 'PASS' else 'FAIL' end, v_n;

  -- pins
  insert into unit_updates(unit_id,title,body,created_by) values (v_unit,'a','',v_admin) returning id into v_u1;
  insert into unit_updates(unit_id,title,body,created_by) values (v_unit,'b','',v_admin) returning id into v_u2;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin)::text, true);
  perform set_unit_update_pinned(v_u1, true);
  perform set_unit_update_pinned(v_u2, true);
  select count(*) into v_pinned from unit_updates where unit_id=v_unit and pinned_at is not null;
  raise notice '% only one pinned (got %)', case when v_pinned=1 and (select pinned_at is not null from unit_updates where id=v_u2) then 'PASS' else 'FAIL' end, v_pinned;
  perform set_unit_update_pinned(v_u2, false);
  select count(*) into v_pinned from unit_updates where unit_id=v_unit and pinned_at is not null;
  raise notice '% unpin leaves none (got %)', case when v_pinned=0 then 'PASS' else 'FAIL' end, v_pinned;

  -- member cannot pin
  perform set_config('request.jwt.claims', json_build_object('sub', v_member)::text, true);
  begin
    perform set_unit_update_pinned(v_u1, true);
    raise notice 'FAIL member could pin';
  exception when others then
    raise notice '% member pin rejected (%)', case when sqlerrm='not_unit_admin' then 'PASS' else 'FAIL' end, sqlerrm;
  end;
end $$;
rollback;
