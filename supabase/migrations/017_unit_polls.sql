-- SSF Unit Hub: quick polls inside a unit
-- Run in Supabase Dashboard -> SQL Editor, after 001..016. Safe to re-run.
-- Unit admins create a poll with 2 to 6 options. Approved members vote once (they may change their
-- vote while the poll is open). Anyone can see the results of a poll in a public unit.
-- The app hides the polls card until get_unit_polls exists, so deploying the code first is safe.

create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  question text not null check (char_length(question) between 3 and 200),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  position smallint not null default 0
);

create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);

create index if not exists polls_unit_idx on public.polls (unit_id, created_at desc);
create index if not exists poll_options_poll_idx on public.poll_options (poll_id, position);
create index if not exists poll_votes_option_idx on public.poll_votes (option_id);

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

-- Polls and options are public to read. Votes are never read directly: results come from get_unit_polls.
drop policy if exists "polls_select_public" on public.polls;
create policy "polls_select_public" on public.polls for select using (true);
drop policy if exists "polls_insert_unit_admin" on public.polls;
create policy "polls_insert_unit_admin" on public.polls
  for insert to authenticated with check (created_by = auth.uid() and public.is_unit_admin(unit_id));
drop policy if exists "polls_delete_unit_admin" on public.polls;
create policy "polls_delete_unit_admin" on public.polls
  for delete to authenticated using (public.is_unit_admin(unit_id));

drop policy if exists "poll_options_select_public" on public.poll_options;
create policy "poll_options_select_public" on public.poll_options for select using (true);
drop policy if exists "poll_options_insert_unit_admin" on public.poll_options;
create policy "poll_options_insert_unit_admin" on public.poll_options
  for insert to authenticated
  with check (exists (select 1 from public.polls p where p.id = poll_id and public.is_unit_admin(p.unit_id)));

-- poll_votes: no direct policies. All writes go through vote_on_poll (security definer).

-- Create a poll and its options in one call. Admin only.
create or replace function public.create_poll(target_unit_id uuid, poll_question text, option_labels text[], poll_closes_at timestamptz default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  i int;
  cleaned text[];
begin
  if auth.uid() is null or not public.is_unit_admin(target_unit_id) then
    raise exception 'Only unit admins can create polls.';
  end if;
  select coalesce(array_agg(trim(l)) filter (where trim(l) <> ''), '{}') into cleaned from unnest(option_labels) as l;
  if array_length(cleaned, 1) is null or array_length(cleaned, 1) < 2 or array_length(cleaned, 1) > 6 then
    raise exception 'A poll needs 2 to 6 options.';
  end if;
  insert into public.polls (unit_id, created_by, question, closes_at)
  values (target_unit_id, auth.uid(), trim(poll_question), poll_closes_at)
  returning id into new_id;
  for i in 1 .. array_length(cleaned, 1) loop
    insert into public.poll_options (poll_id, label, position) values (new_id, cleaned[i], i);
  end loop;
  return new_id;
end;
$$;

-- Cast or change a vote. Approved members only, open polls only.
create or replace function public.vote_on_poll(target_poll_id uuid, target_option_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  poll_row public.polls;
begin
  select * into poll_row from public.polls where id = target_poll_id;
  if not found then raise exception 'Poll not found.'; end if;
  if auth.uid() is null or not public.is_unit_member(poll_row.unit_id) then
    raise exception 'Only approved members of this unit can vote.';
  end if;
  if poll_row.closes_at is not null and poll_row.closes_at <= now() then
    raise exception 'This poll is closed.';
  end if;
  if not exists (select 1 from public.poll_options where id = target_option_id and poll_id = target_poll_id) then
    raise exception 'Invalid option.';
  end if;
  insert into public.poll_votes (poll_id, option_id, user_id)
  values (target_poll_id, target_option_id, auth.uid())
  on conflict (poll_id, user_id) do update set option_id = excluded.option_id, created_at = now();
end;
$$;

-- Polls of a unit with counts and the caller's own vote.
create or replace function public.get_unit_polls(target_unit_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(p_json order by created_at desc), '[]'::jsonb)
  from (
    select
      p.created_at,
      jsonb_build_object(
        'id', p.id,
        'question', p.question,
        'closes_at', p.closes_at,
        'created_at', p.created_at,
        'my_vote', (select v.option_id from public.poll_votes v where v.poll_id = p.id and v.user_id = auth.uid()),
        'total_votes', (select count(*) from public.poll_votes v where v.poll_id = p.id),
        'options', (
          select jsonb_agg(jsonb_build_object(
            'id', o.id,
            'label', o.label,
            'votes', (select count(*) from public.poll_votes v where v.option_id = o.id)
          ) order by o.position)
          from public.poll_options o where o.poll_id = p.id
        )
      ) as p_json
    from public.polls p
    where p.unit_id = target_unit_id
    order by p.created_at desc
    limit 10
  ) s;
$$;

grant select on public.polls, public.poll_options to anon, authenticated;
grant insert, delete on public.polls to authenticated;
grant insert on public.poll_options to authenticated;
grant execute on function public.create_poll(uuid, text, text[], timestamptz) to authenticated;
grant execute on function public.vote_on_poll(uuid, uuid) to authenticated;
grant execute on function public.get_unit_polls(uuid) to anon, authenticated;
