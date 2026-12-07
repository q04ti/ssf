-- SSF Unit Hub: image_url for unit updates and reward items (Backblaze B2 uploads).
-- Run in Supabase Dashboard -> SQL Editor, after 001..009. Safe to re-run.
-- unit_updates.image_url already exists from 001; the "if not exists" keeps this safe.
-- Table level grants (008) and the update/insert RLS policies (006, 007) cover new columns.
-- The value stored is an app-relative URL such as /api/image?key=units/<unit>/updates/<uuid>.webp

alter table public.unit_updates add column if not exists image_url text;
alter table public.reward_items add column if not exists image_url text;
