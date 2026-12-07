-- Manual test for 006_rewards.sql. Run in the Supabase SQL Editor AFTER applying 006.
-- Everything runs inside one transaction and is rolled back at the end.
-- Requirements: an approved unit with an admin and at least one approved non-admin member.
-- Output: NOTICE lines starting with PASS or FAIL. Any FAIL means a bug.
--
-- Race test (two sessions, manual):
--   1. Create an item with stock 1 and cost 1 as admin; give two members >= 1 point.
--   2. In session A: begin; select set_config('request.jwt.claims', '{"sub":"<member A uuid>"}', true);
--      set local role authenticated; select redeem_reward('<item id>');   -- do NOT commit yet
--   3. In session B (same steps with member B): the call blocks on the item row lock.
--   4. In session A: commit. Session B then fails with: out_of_stock.
--   5. Check: select stock from reward_items where id = '<item id>';  -- 0, never negative.

begin;

do $$
declare
  v_unit uuid;
  v_admin uuid;
  v_member uuid;
  v_item uuid;
  v_item2 uuid;
  v_err text;
  v_stock int;
  v_bal record;
begin
  select m.unit_id, m.user_id into v_unit, v_admin
  from unit_members m join units u on u.id = m.unit_id
  where m.role = 'admin' and m.status = 'approved' and u.status = 'approved' limit 1;
  select user_id into v_member from unit_members
  where unit_id = v_unit and status = 'approved' and role = 'member' limit 1;
  if v_unit is null or v_member is null then
    raise exception 'Need an approved unit with an admin and a member';
  end if;

  -- act as the member
  perform set_config('request.jwt.claims', json_build_object('sub', v_member)::text, true);

  -- fixtures (inserted as the table owner, bypassing RLS)
  insert into points_log (unit_id, user_id, points, reason, source_type, awarded_by)
  values (v_unit, v_member, 50, 'test', 'manual', v_admin);
  insert into reward_items (unit_id, title, points_cost, stock, created_by)
  values (v_unit, 'TEST pen', 20, 1, v_admin) returning id into v_item;
  insert into reward_items (unit_id, title, points_cost, stock, created_by)
  values (v_unit, 'TEST bag', 1000, 5, v_admin) returning id into v_item2;

  select * into v_bal from get_my_reward_balance(v_unit);
  -- member may already have earlier points; compare relative values below
  raise notice 'balance before: earned %, spent %, spendable %', v_bal.earned, v_bal.spent, v_bal.spendable;

  -- happy path
  perform redeem_reward(v_item);
  select stock into v_stock from reward_items where id = v_item;
  if v_stock = 0 then raise notice 'PASS happy path decrements stock'; else raise notice 'FAIL stock %', v_stock; end if;
  if (select spendable from get_my_reward_balance(v_unit)) = v_bal.spendable - 20
    then raise notice 'PASS balance reduced by cost'; else raise notice 'FAIL balance'; end if;

  -- last item already taken: out_of_stock, stock stays 0
  begin
    perform redeem_reward(v_item);
    raise notice 'FAIL second redeem should fail';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'out_of_stock' then raise notice 'PASS out_of_stock'; else raise notice 'FAIL got %', v_err; end if;
  end;
  select stock into v_stock from reward_items where id = v_item;
  if v_stock = 0 then raise notice 'PASS stock not negative'; else raise notice 'FAIL stock %', v_stock; end if;

  -- insufficient points
  begin
    perform redeem_reward(v_item2);
    raise notice 'FAIL expected insufficient_points';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'insufficient_points' then raise notice 'PASS insufficient_points'; else raise notice 'FAIL got %', v_err; end if;
  end;

  -- inactive
  update reward_items set is_active = false where id = v_item2;
  begin
    perform redeem_reward(v_item2);
    raise notice 'FAIL expected inactive';
  exception when others then
    get stacked diagnostics v_err = message_text;
    if v_err = 'inactive' then raise notice 'PASS inactive'; else raise notice 'FAIL got %', v_err; end if;
  end;

  -- points_log positive check still in place
  begin
    insert into points_log (unit_id, user_id, points, reason, source_type, awarded_by)
    values (v_unit, v_member, -5, 'neg', 'manual', v_admin);
    raise notice 'FAIL negative points accepted';
  exception when check_violation then
    raise notice 'PASS points_log check intact';
  end;
end $$;

rollback;
