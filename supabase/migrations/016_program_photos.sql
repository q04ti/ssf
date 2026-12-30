-- SSF Unit Hub: program photo wall
-- Run in Supabase Dashboard -> SQL Editor, after 001..015. Safe to re-run.
-- Approved members of a unit can add photos to that unit's programs. Anyone can look at them
-- (programs are public). The file itself lives in the private B2 bucket under
-- units/<unit>/photos/<uuid>.<ext> and is served through /api/image, same as other images.
-- The app hides the photo wall until this table exists, so deploying the code first is safe.

create table if not exists public.program_photos (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  image_url text not null check (image_url like '/api/image?key=%'),
  created_at timestamptz not null default now()
);

create index if not exists program_photos_program_idx on public.program_photos (program_id, created_at desc);
create index if not exists program_photos_uploader_idx on public.program_photos (uploaded_by);

alter table public.program_photos enable row level security;

drop policy if exists "program_photos_select_public" on public.program_photos;
create policy "program_photos_select_public" on public.program_photos
  for select using (true);

-- Insert: approved member of the unit, as themselves, and the program must belong to that unit.
drop policy if exists "program_photos_insert_member" on public.program_photos;
create policy "program_photos_insert_member" on public.program_photos
  for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and public.is_unit_member(unit_id)
    and exists (select 1 from public.programs p where p.id = program_id and p.unit_id = program_photos.unit_id)
  );

-- Delete: the uploader or a unit admin.
drop policy if exists "program_photos_delete_own_or_admin" on public.program_photos;
create policy "program_photos_delete_own_or_admin" on public.program_photos
  for delete to authenticated
  using (uploaded_by = auth.uid() or public.is_unit_admin(unit_id));

-- Limit abuse: at most 12 photos per member per program.
create or replace function public.enforce_program_photo_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.program_photos
      where program_id = new.program_id and uploaded_by = new.uploaded_by) >= 12 then
    raise exception 'You can add up to 12 photos to one program.';
  end if;
  return new;
end;
$$;

drop trigger if exists program_photos_limit on public.program_photos;
create trigger program_photos_limit
  before insert on public.program_photos
  for each row execute function public.enforce_program_photo_limit();

grant select on public.program_photos to anon, authenticated;
grant insert, delete on public.program_photos to authenticated;
