-- 009: weekly activity streaks and one pinned unit update per unit.
-- Run in Supabase Dashboard -> SQL Editor, after 001..008. Safe to re-run. Adds no data.
-- Does not touch the 005 points_log "points > 0" check.
-- The app degrades quietly (no streak shown, Pin button reports "run 009") until this is applied.

-- ============================================================================
-- 1. Weekly streaks (computed on read, no counters, no cron)
--    Week = ISO week, Monday start, in Asia/Kolkata (IST). Never UTC.
--    Activity counted, per unit:
--      * points_log rows (awards and attendance points)
--      * program_rsvps with status = 'going' (created_at), program in that unit
--      * attendances (marked_at), program in that unit
--    No backfill: activity before streak_start_date() is ignored, so everyone starts at 0.
--    The in-progress week does not zero a streak. If this week has no activity yet the
--    streak shows the run ending last week. It becomes 0 once a whole week passes empty.
-- ============================================================================
create or replace function public.streak_start_date()
returns date
language sql
immutable
as $$ select date '2026-12-07' $$;  -- ship week Monday (IST). Activity before this is ignored.

create or replace function public.get_unit_streaks(
  target_unit_id uuid,
  as_of timestamptz default now()
)
returns table (user_id uuid, current_streak integer)
language sql
stable
security definer
set search_path = public
as $$
  with activity as (
    select pl.user_id, pl.created_at as ts
    from public.points_log pl
    where pl.unit_id = target_unit_id
    union all
    select r.user_id, r.created_at
    from public.program_rsvps r
    join public.programs pr on pr.id = r.program_id
    where pr.unit_id = target_unit_id and r.status = 'going'
    union all
    select a.user_id, a.marked_at
    from public.attendances a
    join public.programs pr on pr.id = a.program_id
    where pr.unit_id = target_unit_id
  ),
  weeks as (
    select distinct
      ac.user_id,
      date_trunc('week', ac.ts at time zone 'Asia/Kolkata')::date as wk
    from activity ac
    join public.unit_members um
      on um.unit_id = target_unit_id and um.user_id = ac.user_id and um.status = 'approved'
    where (ac.ts at time zone 'Asia/Kolkata')::date >= public.streak_start_date()
      and ac.ts <= as_of
  ),
  numbered as (
    select w.user_id, w.wk,
           w.wk - (row_number() over (partition by w.user_id order by w.wk) * 7)::int as grp
    from weeks w
  ),
  islands as (
    select n.user_id, n.grp, max(n.wk) as last_wk, count(*)::integer as len
    from numbered n
    group by n.user_id, n.grp
  ),
  cur as (
    select date_trunc('week', as_of at time zone 'Asia/Kolkata')::date as this_wk
  )
  select um.user_id,
         coalesce((
           select i.len from islands i, cur
           where i.user_id = um.user_id and i.last_wk >= cur.this_wk - 7
           order by i.last_wk desc limit 1
         ), 0)::integer as current_streak
  from public.unit_members um
  where um.unit_id = target_unit_id and um.status = 'approved';
$$;

revoke all on function public.get_unit_streaks(uuid, timestamptz) from public;
grant execute on function public.get_unit_streaks(uuid, timestamptz) to anon, authenticated;
grant execute on function public.streak_start_date() to anon, authenticated;

-- ============================================================================
-- 2. Pinned announcement: at most one pinned unit update per unit
-- ============================================================================
alter table public.unit_updates add column if not exists pinned_at timestamptz;

create unique index if not exists unit_updates_one_pinned_per_unit
  on public.unit_updates (unit_id) where pinned_at is not null;

-- Atomic pin/unpin. Pinning unpins the unit's previous pinned post in the same transaction.
create or replace function public.set_unit_update_pinned(target_update_id uuid, pin boolean)
returns public.unit_updates
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unit uuid;
  v_row public.unit_updates;
begin
  select unit_id into v_unit from public.unit_updates where id = target_update_id;
  if v_unit is null then
    raise exception 'update_not_found';
  end if;
  if auth.uid() is null or not public.is_unit_admin(v_unit, auth.uid()) then
    raise exception 'not_unit_admin';
  end if;

  if pin then
    update public.unit_updates set pinned_at = null
    where unit_id = v_unit and pinned_at is not null and id <> target_update_id;
    update public.unit_updates set pinned_at = coalesce(pinned_at, now())
    where id = target_update_id
    returning * into v_row;
  else
    update public.unit_updates set pinned_at = null
    where id = target_update_id
    returning * into v_row;
  end if;
  return v_row;
end;
$$;

revoke all on function public.set_unit_update_pinned(uuid, boolean) from public;
grant execute on function public.set_unit_update_pinned(uuid, boolean) to authenticated;

-- Table grants already cover unit_updates (008); the new column inherits them.
