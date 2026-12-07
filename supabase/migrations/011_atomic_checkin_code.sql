-- 011: atomic check-in code generation. Safe to re-run.
-- One call replaces any existing codes for the program with a single new code,
-- serialised per program with an advisory lock so concurrent calls cannot leave
-- two codes behind. The client passes the expiry (it already computes it in the
-- admin's local time).
create or replace function public.generate_checkin_code(target_program_id uuid, new_expires_at timestamptz)
returns public.checkin_codes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_unit_id uuid;
  v_row public.checkin_codes;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if new_expires_at is null then
    raise exception 'Expiry is required';
  end if;

  select unit_id into v_unit_id from public.programs where id = target_program_id;
  if v_unit_id is null then
    raise exception 'Program not found';
  end if;
  if not public.is_unit_admin(v_unit_id) then
    raise exception 'Only unit admins can generate check-in codes';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(target_program_id::text, 0));

  delete from public.checkin_codes where program_id = target_program_id;

  insert into public.checkin_codes (program_id, code, expires_at, created_by)
  values (
    target_program_id,
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
    new_expires_at,
    v_uid
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.generate_checkin_code(uuid, timestamptz) from public;
grant execute on function public.generate_checkin_code(uuid, timestamptz) to authenticated;
