-- 014: public registered user count for the homepage "Total members" stat.
-- Idempotent, adds no data. Run in the Supabase SQL Editor.
-- Counts rows in public.profiles: every signup gets one via the handle_new_user
-- trigger (001, backfilled in 008), whether or not the email is confirmed and
-- whether or not the user belongs to a unit. Returns only a number.

create or replace function public.get_registered_user_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint from public.profiles;
$$;

revoke all on function public.get_registered_user_count() from public;
grant execute on function public.get_registered_user_count() to anon, authenticated;
