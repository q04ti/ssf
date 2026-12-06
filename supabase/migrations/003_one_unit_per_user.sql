-- SSF Unit Hub: Enforce single unit per user across app and database rules
-- Run in Supabase Dashboard -> SQL Editor (after 001 and 002)

-- 1. Partial unique indexes: one active/pending membership per user, one active unit creator per user
create unique index if not exists idx_unit_members_one_active_per_user
  on public.unit_members (user_id)
  where status in ('pending', 'approved');

create unique index if not exists idx_units_one_active_creator
  on public.units (created_by)
  where status in ('pending', 'approved', 'suspended');

-- 2. Cross-table helper: checks whether a user already belongs to or owns an active/pending unit
create or replace function public.user_has_unit(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.unit_members
    where user_id = check_user
      and status in ('pending', 'approved')
  )
  or exists (
    select 1 from public.units
    where created_by = check_user
      and status in ('pending', 'approved', 'suspended')
  );
$$;

-- 3. Update RLS insert/resubmit policies to reject second-unit creation or join requests
drop policy if exists "units_insert_authenticated" on public.units;
create policy "units_insert_authenticated" on public.units
  for insert with check (
    auth.uid() = created_by
    and status in ('approved', 'pending')
    and not public.user_has_unit(auth.uid())
  );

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
      and status = (select u.status from public.units u where u.id = units.id)
    )
    or (
      created_by = auth.uid()
      and status = 'pending'
      and not public.user_has_unit(auth.uid())
    )
  );

drop policy if exists "unit_members_insert_self_request" on public.unit_members;
create policy "unit_members_insert_self_request" on public.unit_members
  for insert with check (
    auth.uid() = user_id
    and role = 'member'
    and status = 'pending'
    and not public.user_has_unit(auth.uid())
  );
