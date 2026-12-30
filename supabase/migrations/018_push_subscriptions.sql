-- SSF Unit Hub: web push subscriptions
-- Run in Supabase Dashboard -> SQL Editor, after 001..017. Safe to re-run.
-- One row per browser/phone a member allowed alerts on. The browser gives us endpoint + keys.
-- Only the owner can read or change their rows. The server (service role) reads all rows to send alerts.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "push_subscriptions_insert_own" on public.push_subscriptions;
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "push_subscriptions_update_own" on public.push_subscriptions;
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Which reminders were already sent, so the hourly job never sends the same one twice.
create table if not exists public.push_reminders_sent (
  program_id uuid not null references public.programs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (program_id, user_id)
);
alter table public.push_reminders_sent enable row level security;
-- No policies on purpose: only the service role (the /api/push-reminders job) touches this table.

-- ----------------------------------------------------------------------------------------------
-- Database Webhooks (Supabase Dashboard -> Database -> Webhooks). Create three, all "HTTP Request", POST,
-- URL  https://<your-site>/api/push-notify   with header  x-webhook-secret: <PUSH_WEBHOOK_SECRET>
--   1. table public.programs      event INSERT
--   2. table public.circulars     event INSERT
--   3. table public.unit_updates  event INSERT
-- ----------------------------------------------------------------------------------------------
