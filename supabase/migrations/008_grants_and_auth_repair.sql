-- 008: table grants for the API roles, and a guarded auth repair block.
-- Run in Supabase Dashboard -> SQL Editor, after 001..007. Safe to re-run. Adds no data.
--
-- NOTE: This file is RECONSTRUCTED from the symptoms and intent of the SQL that was
-- run by hand on the live project at launch. It is not a copy of that SQL.
-- It is a new amendment so repo history matches the live DB (006 already ran live).
-- It does not touch the 005 points_log "points > 0" check.
--
-- Row access is still governed by the RLS policies in 001..007. These grants only
-- give the API roles table privileges so RLS can be evaluated at all; without them
-- PostgREST returns "permission denied for table ...".

-- ============================================================================
-- 1. Schema usage
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- ============================================================================
-- 2. Base tables (001). Signed-in users get full DML (RLS limits rows).
--    Anonymous visitors get read access only; RLS decides what they can see.
-- ============================================================================
grant select, insert, update, delete on
  public.profiles,
  public.units,
  public.unit_members,
  public.programs,
  public.program_rsvps,
  public.circulars,
  public.unit_updates,
  public.attendances,
  public.points_log,
  public.badges,
  public.checkin_codes,
  public.checkin_submissions
to authenticated;

grant select on
  public.profiles,
  public.units,
  public.unit_members,
  public.programs,
  public.program_rsvps,
  public.circulars,
  public.unit_updates,
  public.attendances,
  public.points_log,
  public.badges,
  public.checkin_codes,
  public.checkin_submissions
to anon;

-- ============================================================================
-- 3. Rewards tables (006), exactly as applied live.
-- ============================================================================
grant select, insert, update, delete on public.reward_items to anon, authenticated;
grant select, insert, update, delete on public.reward_redemptions to anon, authenticated;

-- ============================================================================
-- 4. Sequences: none are used (all keys are uuid), but cover any that exist.
-- ============================================================================
grant usage, select on all sequences in schema public to anon, authenticated;

-- ============================================================================
-- 5. Functions: 005 and 006 already grant/revoke execute on their RPCs explicitly.
--    The older RPCs keep PostgreSQL's default (execute for PUBLIC), so nothing to add.
-- ============================================================================

-- ============================================================================
-- 6. Auth repair (RECONSTRUCTED, guarded, idempotent).
--    Users inserted by hand into auth.users have no auth.identities row and NULL
--    token columns, which makes GoTrue fail login with "Database error querying
--    schema". Users created through normal signup are unaffected, and this block
--    does nothing on an empty database or when auth tables/columns are absent.
-- ============================================================================
do $$
declare
  col text;
  has_provider_id boolean;
  has_identity_id boolean;
begin
  if to_regclass('auth.users') is null then
    return;
  end if;

  -- 6a. Token columns: replace NULL with '' (only columns that exist in this GoTrue version).
  foreach col in array array[
    'confirmation_token', 'recovery_token', 'email_change_token_new',
    'email_change', 'email_change_token_current', 'phone_change',
    'phone_change_token', 'reauthentication_token'
  ] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'auth' and table_name = 'users'
        and column_name = col and data_type in ('character varying', 'text')
    ) then
      execute format('update auth.users set %1$I = '''' where %1$I is null', col);
    end if;
  end loop;

  -- 6b. Missing email identities for existing users.
  if to_regclass('auth.identities') is null then
    return;
  end if;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
  ) into has_provider_id;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities'
      and column_name = 'id' and data_type = 'uuid'
  ) into has_identity_id;

  if has_provider_id then
    -- Newer GoTrue: provider_id is required (the user id as text for the email provider).
    execute $q$
      insert into auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
      select u.id, u.id::text, 'email',
             jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
             now(), now(), now()
      from auth.users u
      where u.email is not null
        and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')
    $q$;
  elsif has_identity_id then
    -- Older GoTrue without provider_id.
    execute $q$
      insert into auth.identities (id, user_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
      select gen_random_uuid(), u.id, 'email',
             jsonb_build_object('sub', u.id::text, 'email', u.email),
             now(), now(), now()
      from auth.users u
      where u.email is not null
        and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')
    $q$;
  end if;
end $$;
