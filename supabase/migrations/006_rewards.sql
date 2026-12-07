-- SSF Unit Hub: rewards catalogue and points redemption
-- Run in Supabase Dashboard -> SQL Editor, after 001..005. Safe to re-run.
--
-- Points model:
--   * public.points_log is NOT modified. Its points > 0 check from 005 stays.
--   * Leaderboards, levels and certificates keep using lifetime EARNED points
--     (points_log only), so redeeming a reward never demotes a member.
--   * Spendable balance = sum(points_log.points) - sum(reward_redemptions.points_cost)
--     for the member in that unit. Use get_my_reward_balance(unit) to read it.
--
-- No seed data: reward_items starts empty. Unit admins set titles, prices and stock.
-- Redemption happens only through redeem_reward(), which runs in one transaction
-- with a row lock on the item and an advisory lock per (unit, member).

-- ============================================================================
-- Tables
-- ============================================================================
create table if not exists public.reward_items (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text,
  points_cost integer not null check (points_cost > 0),
  stock integer not null check (stock >= 0),
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  item_id uuid references public.reward_items(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_title text not null,
  points_cost integer not null check (points_cost > 0),
  status text not null default 'pending' check (status in ('pending', 'handed_over')),
  handed_over_at timestamptz,
  handed_over_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Upper bounds (also enforced in the UI). Added separately so re-running on an
-- existing table works; existing rows above the cap would make this fail loudly.
alter table public.reward_items drop constraint if exists reward_items_points_cost_max;
alter table public.reward_items add constraint reward_items_points_cost_max check (points_cost <= 1000000);
alter table public.reward_items drop constraint if exists reward_items_stock_max;
alter table public.reward_items add constraint reward_items_stock_max check (stock <= 100000);

create index if not exists idx_reward_items_unit on public.reward_items (unit_id, created_at desc);
create index if not exists idx_reward_redemptions_unit_created on public.reward_redemptions (unit_id, created_at desc);
create index if not exists idx_reward_redemptions_unit_user on public.reward_redemptions (unit_id, user_id);

create or replace function public.touch_reward_item_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists reward_items_touch_updated_at on public.reward_items;
create trigger reward_items_touch_updated_at
  before update on public.reward_items
  for each row execute function public.touch_reward_item_updated_at();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.reward_items enable row level security;
alter table public.reward_redemptions enable row level security;

-- Unit admins see every item of their unit. Everyone else (members, non-members,
-- logged out) sees only active items of approved units.
drop policy if exists "reward_items_select" on public.reward_items;
create policy "reward_items_select" on public.reward_items
  for select using (
    public.is_unit_admin(unit_id)
    or (is_active and public.get_unit_status(unit_id) = 'approved')
  );

drop policy if exists "reward_items_insert_admin" on public.reward_items;
create policy "reward_items_insert_admin" on public.reward_items
  for insert with check (public.is_unit_admin(unit_id) and created_by = auth.uid());

drop policy if exists "reward_items_update_admin" on public.reward_items;
create policy "reward_items_update_admin" on public.reward_items
  for update using (public.is_unit_admin(unit_id)) with check (public.is_unit_admin(unit_id));

drop policy if exists "reward_items_delete_admin" on public.reward_items;
create policy "reward_items_delete_admin" on public.reward_items
  for delete using (public.is_unit_admin(unit_id));

-- No insert policy on redemptions: rows are created only by redeem_reward().
drop policy if exists "reward_redemptions_select" on public.reward_redemptions;
create policy "reward_redemptions_select" on public.reward_redemptions
  for select using (user_id = auth.uid() or public.is_unit_admin(unit_id));

drop policy if exists "reward_redemptions_update_admin" on public.reward_redemptions;
create policy "reward_redemptions_update_admin" on public.reward_redemptions
  for update using (public.is_unit_admin(unit_id)) with check (public.is_unit_admin(unit_id));

-- Admins may only change the handover fields, never the amounts or owner.
create or replace function public.guard_reward_redemption_update()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.unit_id is distinct from old.unit_id
     or new.item_id is distinct from old.item_id
     or new.user_id is distinct from old.user_id
     or new.item_title is distinct from old.item_title
     or new.points_cost is distinct from old.points_cost
     or new.created_at is distinct from old.created_at then
    raise exception 'redemption_immutable' using errcode = 'P0001';
  end if;
  if new.status = 'handed_over' and old.status = 'pending' then
    new.handed_over_at := now();
    new.handed_over_by := auth.uid();
  elsif new.status is distinct from old.status then
    raise exception 'redemption_status_locked' using errcode = 'P0001';
  elsif new.handed_over_at is distinct from old.handed_over_at
     or new.handed_over_by is distinct from old.handed_over_by then
    -- Handover metadata is set only by the pending -> handed_over transition.
    raise exception 'redemption_immutable' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists reward_redemptions_guard_update on public.reward_redemptions;
create trigger reward_redemptions_guard_update
  before update on public.reward_redemptions
  for each row execute function public.guard_reward_redemption_update();

-- ============================================================================
-- Balance
-- ============================================================================
create or replace function public.get_my_reward_balance(target_unit uuid)
returns table (earned integer, spent integer, spendable integer)
language sql
stable
security definer
set search_path = public
as $$
  with e as (
    select coalesce(sum(points), 0)::integer as v
    from public.points_log
    where unit_id = target_unit and user_id = auth.uid()
  ), s as (
    select coalesce(sum(points_cost), 0)::integer as v
    from public.reward_redemptions
    where unit_id = target_unit and user_id = auth.uid()
  )
  select e.v, s.v, (e.v - s.v)::integer from e, s
  where auth.uid() is not null;
$$;

revoke all on function public.get_my_reward_balance(uuid) from public;
grant execute on function public.get_my_reward_balance(uuid) to authenticated;

-- ============================================================================
-- Redeem. Error codes (raised as exception message): not_authenticated,
-- item_not_found, not_member, inactive, out_of_stock, insufficient_points.
-- ============================================================================
create or replace function public.redeem_reward(target_item_id uuid)
returns public.reward_redemptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_unit uuid;
  v_item public.reward_items;
  v_earned integer;
  v_spent integer;
  v_row public.reward_redemptions;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select unit_id into v_unit from public.reward_items where id = target_item_id;
  if v_unit is null then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;

  -- Serialise all redemptions by the same member in this unit (no double spend).
  perform pg_advisory_xact_lock(hashtextextended(v_unit::text || ':' || v_uid::text, 0));

  -- Lock the item row so concurrent redeemers of the last item queue up.
  select * into v_item from public.reward_items where id = target_item_id for update;
  if not found then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;

  if public.get_unit_status(v_item.unit_id) is distinct from 'approved' then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;
  if not public.is_unit_member(v_item.unit_id, v_uid) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  if not v_item.is_active then
    raise exception 'inactive' using errcode = 'P0001';
  end if;
  if v_item.stock <= 0 then
    raise exception 'out_of_stock' using errcode = 'P0001';
  end if;

  select coalesce(sum(points), 0) into v_earned
    from public.points_log where unit_id = v_item.unit_id and user_id = v_uid;
  select coalesce(sum(points_cost), 0) into v_spent
    from public.reward_redemptions where unit_id = v_item.unit_id and user_id = v_uid;
  if v_earned - v_spent < v_item.points_cost then
    raise exception 'insufficient_points' using errcode = 'P0001';
  end if;

  update public.reward_items set stock = stock - 1 where id = v_item.id;

  insert into public.reward_redemptions (unit_id, item_id, user_id, item_title, points_cost)
  values (v_item.unit_id, v_item.id, v_uid, v_item.title, v_item.points_cost)
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.redeem_reward(uuid) from public;
grant execute on function public.redeem_reward(uuid) to authenticated;
