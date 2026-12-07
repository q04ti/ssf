-- 013: deleting a reward item must work even if it has redemptions.
-- reward_redemptions.item_id is "on delete set null" (006), but the guard trigger rejected
-- every item_id change. Allow only the change from a non-null id to NULL; everything else
-- stays immutable. Redemption history (title, cost, user, timestamps) is kept intact.
-- Idempotent.

create or replace function public.guard_reward_redemption_update()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.unit_id is distinct from old.unit_id
     or (new.item_id is distinct from old.item_id
         and not (old.item_id is not null and new.item_id is null))
     or new.user_id is distinct from old.user_id
     or new.item_title is distinct from old.item_title
     or new.points_cost is distinct from old.points_cost
     or new.created_at is distinct from old.created_at then
    raise exception 'redemption_immutable' using errcode = 'P0001';
  end if;
  if new.status = 'handed_over' and old.status = 'pending' then
    new.handed_over_at := now();
    new.handed_over_by := auth.uid();
  elsif new.status is distinct from old.status then
    raise exception 'redemption_status_locked' using errcode = 'P0001';
  elsif new.handed_over_at is distinct from old.handed_over_at
     or new.handed_over_by is distinct from old.handed_over_by then
    -- Handover metadata is set only by the pending -> handed_over transition.
    raise exception 'redemption_immutable' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists reward_redemptions_guard_update on public.reward_redemptions;
create trigger reward_redemptions_guard_update
  before update on public.reward_redemptions
  for each row execute function public.guard_reward_redemption_update();
