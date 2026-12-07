-- 012: trending units ranking (last 30 days). Idempotent, adds no data.
-- Ranks approved units by programs held, then points earned, in the last 30 days.
-- Tie-breakers: member_count desc, created_at desc.

create or replace function public.get_trending_unit_ids()
returns table (
  unit_id uuid,
  programs_30d integer,
  points_30d integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id as unit_id,
    (
      select count(*)::integer
      from public.programs pr
      where pr.unit_id = u.id
        and pr.date >= ((now() at time zone 'Asia/Kolkata')::date - 30)
        and pr.date <= (now() at time zone 'Asia/Kolkata')::date
    ) as programs_30d,
    coalesce((
      select sum(pl.points)::integer
      from public.points_log pl
      where pl.unit_id = u.id
        and pl.created_at >= now() - interval '30 days'
    ), 0) as points_30d
  from public.units u
  where u.status = 'approved'
  order by
    programs_30d desc,
    points_30d desc,
    (select count(*) from public.unit_members um where um.unit_id = u.id and um.status = 'approved') desc,
    u.created_at desc;
$$;

revoke all on function public.get_trending_unit_ids() from public;
grant execute on function public.get_trending_unit_ids() to anon, authenticated;
