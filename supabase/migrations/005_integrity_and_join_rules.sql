-- SSF Unit Hub: data integrity and join rules (M2, M6, M7, M12)
-- Run in Supabase Dashboard -> SQL Editor (after 001..004). Safe to re-run.
-- The client already enforces these rules; this migration enforces them in the database.
--
-- Data changes made by this script (review before running):
--   * points_log rows with points <= 0 are copied to public.points_log_removed_005
--     (created on first run, never overwritten) and then deleted. Leaderboard and
--     level totals can shift. Check first: select * from points_log where points <= 0;
--   * units whose slug is reserved are renamed to '<slug>-unit' (or '<slug>-unit-2',
--     '-3', ... if taken). Their public /u/<slug> URL changes. Old and new slugs are
--     recorded in public.units_slug_renamed_005. Check first:
--     select id, slug from units where slug in ('admin','api','auth','certificate',
--       'create-unit','dashboard','login','logout','signup','units','u');
--   * duplicate check-in codes are reduced to the newest one per program.

-- ============================================================================
-- M12: points must be positive. Remove existing violating rows first.
-- ============================================================================
create table if not exists public.points_log_removed_005 as
  select * from public.points_log where false;

insert into public.points_log_removed_005
select * from public.points_log pl
where pl.points <= 0
  and not exists (select 1 from public.points_log_removed_005 b where b.id = pl.id);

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
create table if not exists public.units_slug_renamed_005 (
  unit_id uuid primary key,
  old_slug text not null,
  new_slug text not null,
  renamed_at timestamptz not null default now()
);

do $$
declare
  r record;
  candidate text;
  n int;
begin
  for r in
    select id, slug from public.units
    where slug in (
      'admin', 'api', 'auth', 'certificate', 'create-unit', 'dashboard',
      'login', 'logout', 'signup', 'units', 'u'
    )
  loop
    candidate := r.slug || '-unit';
    n := 1;
    while exists (select 1 from public.units where slug = candidate) loop
      n := n + 1;
      candidate := r.slug || '-unit-' || n;
    end loop;
    insert into public.units_slug_renamed_005 (unit_id, old_slug, new_slug)
    values (r.id, r.slug, candidate)
    on conflict (unit_id) do nothing;
    update public.units set slug = candidate where id = r.id;
  end loop;
end $$;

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
-- index is added: the client inserts the new code first and then deletes older
-- ones, which a unique index on program_id would block. Transient duplicates are
-- harmless because the admin lookup picks the newest unexpired code.
-- ============================================================================
delete from public.checkin_codes c
using public.checkin_codes newer
where c.program_id = newer.program_id
  and (c.created_at, c.id) < (newer.created_at, newer.id);

-- ============================================================================
-- M16: name lookup for unit admins (profiles select policy only allows own row
-- or platform admin). Returns names only for users that belong to a unit the
-- caller administers, or for any user when the caller is a platform admin.
-- ============================================================================
create or replace function public.get_profile_names_for_admin(target_ids uuid[])
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name
  from public.profiles p
  where p.id = any(target_ids)
    and (
      p.id = auth.uid()
      or public.is_platform_admin()
      or exists (
        select 1 from public.unit_members m
        where m.user_id = p.id and public.is_unit_admin(m.unit_id)
      )
    );
$$;

revoke all on function public.get_profile_names_for_admin(uuid[]) from public;
grant execute on function public.get_profile_names_for_admin(uuid[]) to authenticated;
