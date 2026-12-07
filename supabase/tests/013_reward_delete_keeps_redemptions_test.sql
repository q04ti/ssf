-- Manual test for 013_reward_delete_keeps_redemptions.sql. Run in the Supabase SQL Editor AFTER applying 013.
-- Runs in one transaction and rolls back. Needs an approved unit with an admin and an approved member.
-- Output: NOTICE lines starting with PASS or FAIL.

begin;

do $$
declare
  v_unit uuid;
  v_admin uuid;
  v_member uuid;
  v_item uuid;
  v_item2 uuid;
  v_red uuid;
  v_err text;
  r record;
begin
  select m.unit_id, m.user_id into v_unit, v_admin
  from unit_members m join units u on u.id = m.unit_id
  where m.role = 'admin' and m.status = 'approved' and u.status = 'approved' limit 1;
  select user_id into v_member from unit_members
  where unit_id = v_unit and status = 'approved' and role = 'member' limit 1;
  if v_unit is null or v_member is null then
    raise exception 'Need an approved unit with an admin and a member';
  end if;

  insert into reward_items (unit_id, title, points_cost, stock, created_by)
  values (v_unit, 'TEST pen', 20, 5, v_admin) returning id into v_item;
  insert into reward_items (unit_id, title, points_cost, stock, created_by)
  values (v_unit, 'TEST bag', 30, 5, v_admin) returning id into v_item2;
  insert into reward_redemptions (unit_id, item_id, user_id, item_title, points_cost)
  values (v_unit, v_item, v_member, 'TEST pen', 20) returning id into v_red;

  -- other item_id changes still fail
  begin
    update reward_redemptions set item_id = v_item2 where id = v_red;
    raise notice 'FAIL item_id change to another item accepted';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'redemption_immutable' then raise notice 'PASS item_id to another item blocked'; else raise notice 'FAIL got %', v_err; end if;
  end;

  -- other columns still immutable
  begin
    update reward_redemptions set points_cost = 1 where id = v_red;
    raise notice 'FAIL points_cost change accepted';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'redemption_immutable' then raise notice 'PASS points_cost blocked'; else raise notice 'FAIL got %', v_err; end if;
  end;
  begin
    update reward_redemptions set item_title = 'x' where id = v_red;
    raise notice 'FAIL item_title change accepted';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'redemption_immutable' then raise notice 'PASS item_title blocked'; else raise notice 'FAIL got %', v_err; end if;
  end;

  -- deleting the redeemed item succeeds and keeps the redemption
  begin
    delete from reward_items where id = v_item;
    select * into r from reward_redemptions where id = v_red;
    if r.id is not null and r.item_id is null and r.item_title = 'TEST pen' and r.points_cost = 20
       and r.user_id = v_member and r.status = 'pending'
      then raise notice 'PASS delete keeps redemption with item_id null';
      else raise notice 'FAIL redemption not intact after delete'; end if;
  exception when others then
    get stacked diagnostics v_err = message_text;
    raise notice 'FAIL delete raised %', v_err;
  end;

  -- item_id cannot be set back to a value
  begin
    update reward_redemptions set item_id = v_item2 where id = v_red;
    raise notice 'FAIL item_id set from null accepted';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'redemption_immutable' then raise notice 'PASS item_id from null blocked'; else raise notice 'FAIL got %', v_err; end if;
  end;
end $$;

rollback;
