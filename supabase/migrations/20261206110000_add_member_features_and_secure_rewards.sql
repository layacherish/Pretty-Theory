-- Pretty Theory member features, secure Glow Points and Stripe billing support.
-- This migration is committed to the preview branch only; it is not applied to production.

create table if not exists public.beauty_journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  content text not null default '' check (char_length(content) <= 12000),
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.beauty_journal_entries enable row level security;
create policy "members manage only their private journal" on public.beauty_journal_entries
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.beauty_journal_entries to authenticated;

create table if not exists public.beauty_shelf_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 160),
  category text not null default 'Other' check (char_length(category) <= 60),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now()
);
alter table public.beauty_shelf_items enable row level security;
create policy "members manage their own beauty shelf" on public.beauty_shelf_items
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.beauty_shelf_items to authenticated;

create table if not exists public.beauty_moodboard_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  notes text not null default '' check (char_length(notes) <= 4000),
  image_url text check (image_url is null or char_length(image_url) <= 2048),
  created_at timestamptz not null default now()
);
alter table public.beauty_moodboard_items enable row level security;
create policy "members manage their own moodboard" on public.beauty_moodboard_items
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.beauty_moodboard_items to authenticated;

create table if not exists public.beauty_calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  notes text not null default '' check (char_length(notes) <= 4000),
  event_date date not null,
  created_at timestamptz not null default now()
);
alter table public.beauty_calendar_events enable row level security;
create policy "members manage their own beauty calendar" on public.beauty_calendar_events
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.beauty_calendar_events to authenticated;

create table if not exists public.beauty_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skin_feel text not null check (skin_feel in ('Comfortable','Tight','Itchy','Sensitive','Not sure')),
  oiliness text not null check (oiliness in ('Balanced','Oily','Dry','Combination','Not sure')),
  dryness text not null check (dryness in ('No','A little','Yes')),
  breakouts text not null check (breakouts in ('None','A little','Some','A lot')),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
alter table public.beauty_checkins enable row level security;
create policy "members manage their own checkins" on public.beauty_checkins
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.beauty_checkins to authenticated;

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  media_path text,
  read_at timestamptz,
  deleted_by_sender boolean not null default false,
  deleted_by_recipient boolean not null default false,
  created_at timestamptz not null default now(),
  constraint direct_messages_not_self check (sender_id <> recipient_id),
  constraint direct_messages_has_content check (char_length(body) > 0 or media_path is not null)
);
create index if not exists direct_messages_pair_created_idx on public.direct_messages(sender_id, recipient_id, created_at desc);
create index if not exists direct_messages_recipient_created_idx on public.direct_messages(recipient_id, created_at desc);
alter table public.direct_messages enable row level security;

create policy "mutual followers can read their messages" on public.direct_messages
  for select to authenticated using (
    (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()))
    and exists (
      select 1 from public.follows f
      where f.follower_id = sender_id and f.following_id = recipient_id
    )
    and exists (
      select 1 from public.follows f
      where f.follower_id = recipient_id and f.following_id = sender_id
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = sender_id and b.blocked_id = recipient_id)
         or (b.blocker_id = recipient_id and b.blocked_id = sender_id)
    )
    and not ((sender_id = (select auth.uid()) and deleted_by_sender)
          or (recipient_id = (select auth.uid()) and deleted_by_recipient))
  );

create policy "only mutual followers can send messages" on public.direct_messages
  for insert to authenticated with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.follows f
      where f.follower_id = sender_id and f.following_id = recipient_id
    )
    and exists (
      select 1 from public.follows f
      where f.follower_id = recipient_id and f.following_id = sender_id
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = sender_id and b.blocked_id = recipient_id)
         or (b.blocker_id = recipient_id and b.blocked_id = sender_id)
    )
  );

create policy "message participants may update message state" on public.direct_messages
  for update to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  with check (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create or replace function private.guard_direct_message_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.sender_id is distinct from old.sender_id
     or new.recipient_id is distinct from old.recipient_id
     or new.body is distinct from old.body
     or new.media_path is distinct from old.media_path
     or new.created_at is distinct from old.created_at then
    raise exception 'Message content and participants cannot be edited.';
  end if;
  if auth.uid() = old.recipient_id then
    if new.deleted_by_sender is distinct from old.deleted_by_sender then
      raise exception 'You can only change your own message visibility.';
    end if;
  elsif auth.uid() = old.sender_id then
    if new.read_at is distinct from old.read_at then
      raise exception 'Only the recipient can mark a message as read.';
    end if;
  else
    raise exception 'You are not a participant in this message.';
  end if;
  return new;
end;
$$;
drop trigger if exists direct_messages_guard_update on public.direct_messages;
create trigger direct_messages_guard_update before update on public.direct_messages
  for each row execute function private.guard_direct_message_update();
grant select, insert, update on public.direct_messages to authenticated;

create table if not exists public.mimi_inbox_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 4000),
  message_type text not null default 'note' check (message_type in ('welcome','beauty_tip','announcement','feature_update','reward','note')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mimi_inbox_user_created_idx on public.mimi_inbox_messages(user_id, created_at desc);
alter table public.mimi_inbox_messages enable row level security;
create policy "members read their Mimi inbox" on public.mimi_inbox_messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "members mark their Mimi notes read" on public.mimi_inbox_messages
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, update on public.mimi_inbox_messages to authenticated;

create table if not exists public.glow_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id text not null check (reward_id in ('mimi-stickers','mini-lesson','journal-cover','routine-card')),
  points_spent integer not null check (points_spent > 0),
  created_at timestamptz not null default now()
);
alter table public.glow_redemptions enable row level security;
create policy "members can view their own Glow Bank rewards" on public.glow_redemptions
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.glow_redemptions to authenticated;
revoke insert, update, delete on public.glow_redemptions from anon, authenticated;

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);
alter table public.stripe_webhook_events enable row level security;
revoke all on public.stripe_webhook_events from anon, authenticated;
grant all on public.stripe_webhook_events to service_role;

-- A single official profile can be linked after the Mimi profile is created in Supabase.
create table if not exists private.mimi_official_accounts (
  singleton_id integer primary key check (singleton_id = 1),
  profile_id uuid references public.profiles(id) on delete set null
);
insert into private.mimi_official_accounts(singleton_id,profile_id) values (1,null)
on conflict (singleton_id) do nothing;

create or replace function private.send_mimi_follow_welcome()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  mimi_id uuid;
begin
  select profile_id into mimi_id from private.mimi_official_accounts where singleton_id = 1;
  if mimi_id is not null and new.following_id = mimi_id then
    insert into public.mimi_inbox_messages(user_id,title,body,message_type)
    values (
      new.follower_id,
      'Welcome to my little corner! ♡',
      'HIIII BEAUTY!! 💗 I’m so happy you’re here! Welcome to the Velvet Lounge. This is where we share beauty journeys, talk skincare, exchange makeup tips, and hype each other up. Don’t be shy — share your looks, your favorite products, and your little glow moments. There is no pressure to look perfect. We’re all learning and glowing together. Love you already! — Mimi ♡',
      'welcome'
    );
  end if;
  return new;
end;
$$;
drop trigger if exists follows_mimi_welcome on public.follows;
create trigger follows_mimi_welcome after insert on public.follows
  for each row execute function private.send_mimi_follow_welcome();

-- All private member photo storage stays in non-public buckets.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
  ('private-beauty-journal','private-beauty-journal',false,5242880,array['image/jpeg','image/png','image/webp']),
  ('direct-message-media','direct-message-media',false,4194304,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;

create policy "members access their own journal photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'private-beauty-journal' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "members upload their own journal photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'private-beauty-journal' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "members delete their own journal photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'private-beauty-journal' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "message participants can view message photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'direct-message-media'
    and exists (
      select 1 from public.direct_messages dm
      where dm.media_path = name
        and (dm.sender_id = (select auth.uid()) or dm.recipient_id = (select auth.uid()))
    )
  );
create policy "mutual followers can upload message photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'direct-message-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.follows f1
      join public.follows f2 on f2.follower_id = f1.following_id and f2.following_id = f1.follower_id
      where f1.follower_id = (select auth.uid())
        and f1.following_id = ((storage.foldername(name))[2])::uuid
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = (select auth.uid()) and b.blocked_id = ((storage.foldername(name))[2])::uuid)
         or (b.blocker_id = ((storage.foldername(name))[2])::uuid and b.blocked_id = (select auth.uid()))
    )
  );
create policy "senders can delete their own message photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'direct-message-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Award points only from trusted server routes, not directly from a browser request.
drop policy if exists "members manage own skin ritual progress" on public.skin_ritual_progress;
create policy "members read own skin ritual progress" on public.skin_ritual_progress
  for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.skin_ritual_progress from anon, authenticated;
grant select on public.skin_ritual_progress to authenticated;

grant usage on schema private to authenticated;

create or replace function private.complete_skin_ritual_for_user(
  p_user_id uuid,
  p_completed_tasks text[],
  p_quiz_correct boolean default false
)
returns public.skin_ritual_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_row public.skin_ritual_progress;
  today_date date := (now() at time zone 'utc')::date;
  tasks text[] := coalesce(p_completed_tasks, '{}');
  all_done boolean;
  points_to_add integer := 0;
  next_streak integer := 0;
  yesterday date := ((now() at time zone 'utc')::date - 1);
begin
  if p_user_id is null or exists (select 1 from unnest(tasks) t where t not in ('AM glow','Your skin''s mood','PM reset')) then
    raise exception 'Invalid ritual progress.';
  end if;
  all_done := ('AM glow'=any(tasks) and 'Your skin''s mood'=any(tasks) and 'PM reset'=any(tasks));
  select * into current_row from public.skin_ritual_progress where user_id=p_user_id for update;
  if not found then
    insert into public.skin_ritual_progress(user_id,points,streak,completed_tasks)
    values(p_user_id,0,0,'{}') returning * into current_row;
  end if;
  if all_done and current_row.last_completed_date is distinct from today_date then
    points_to_add := points_to_add + 15;
    next_streak := case when current_row.last_completed_date = yesterday then current_row.streak + 1 else 1 end;
    current_row.last_completed_date := today_date;
    current_row.streak := next_streak;
  end if;
  if coalesce(p_quiz_correct,false) and current_row.quiz_completed_date is distinct from today_date then
    points_to_add := points_to_add + 10;
    current_row.quiz_completed_date := today_date;
  end if;
  update public.skin_ritual_progress
    set points = current_row.points + points_to_add,
        streak = current_row.streak,
        last_completed_date = current_row.last_completed_date,
        completed_tasks = tasks,
        quiz_completed_date = current_row.quiz_completed_date,
        updated_at = now()
    where user_id = p_user_id
    returning * into current_row;
  return current_row;
end;
$$;
revoke all on function private.complete_skin_ritual_for_user(uuid,text[],boolean) from public, anon;
grant execute on function private.complete_skin_ritual_for_user(uuid,text[],boolean) to authenticated;

create or replace function public.complete_skin_ritual(
  p_completed_tasks text[],
  p_quiz_correct boolean default false
)
returns public.skin_ritual_progress
language sql
security invoker
set search_path = ''
as $$
  select private.complete_skin_ritual_for_user((select auth.uid()),p_completed_tasks,p_quiz_correct);
$$;
revoke all on function public.complete_skin_ritual(text[],boolean) from public, anon;
grant execute on function public.complete_skin_ritual(text[],boolean) to authenticated;

create or replace function private.redeem_glow_reward_for_user(p_user_id uuid,p_reward_id text)
returns public.glow_redemptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  reward_cost integer;
  current_points integer;
  redemption public.glow_redemptions;
begin
  if p_user_id is null then raise exception 'Sign in to redeem rewards.'; end if;
  reward_cost := case p_reward_id
    when 'mimi-stickers' then 120
    when 'mini-lesson' then 220
    when 'journal-cover' then 300
    when 'routine-card' then 180
    else null
  end;
  if reward_cost is null then raise exception 'That reward is not available.'; end if;
  select points into current_points from public.skin_ritual_progress where user_id=p_user_id for update;
  if current_points is null or current_points < reward_cost then raise exception 'You do not have enough Glow Points.'; end if;
  update public.skin_ritual_progress set points=points-reward_cost,updated_at=now() where user_id=p_user_id;
  insert into public.glow_redemptions(user_id,reward_id,points_spent)
  values(p_user_id,p_reward_id,reward_cost) returning * into redemption;
  return redemption;
end;
$$;
revoke all on function private.redeem_glow_reward_for_user(uuid,text) from public, anon;
grant execute on function private.redeem_glow_reward_for_user(uuid,text) to authenticated;

create or replace function public.redeem_glow_reward(p_reward_id text)
returns public.glow_redemptions
language sql
security invoker
set search_path = ''
as $$
  select private.redeem_glow_reward_for_user((select auth.uid()),p_reward_id);
$$;
revoke all on function public.redeem_glow_reward(text) from public, anon;
grant execute on function public.redeem_glow_reward(text) to authenticated;

revoke all on function private.send_mimi_follow_welcome() from public, anon, authenticated;
revoke all on function private.guard_direct_message_update() from public, anon, authenticated;


-- Participants can change only their own read/deleted state; message content is immutable.
create or replace function private.guard_direct_message_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.sender_id is distinct from old.sender_id
     or new.recipient_id is distinct from old.recipient_id
     or new.body is distinct from old.body
     or new.media_path is distinct from old.media_path
     or new.created_at is distinct from old.created_at then
    raise exception 'Message content and participants cannot be edited.';
  end if;
  if auth.uid() = old.recipient_id then
    if new.deleted_by_sender is distinct from old.deleted_by_sender then
      raise exception 'You can only change your own message visibility.';
    end if;
  elsif auth.uid() = old.sender_id then
    if new.read_at is distinct from old.read_at
       or new.deleted_by_recipient is distinct from old.deleted_by_recipient then
      raise exception 'You can only change your own message visibility.';
    end if;
  else
    raise exception 'You are not a participant in this message.';
  end if;
  return new;
end;
$$;

create or replace function private.guard_mimi_inbox_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() <> old.user_id
     or new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.title is distinct from old.title
     or new.body is distinct from old.body
     or new.message_type is distinct from old.message_type
     or new.created_at is distinct from old.created_at then
    raise exception 'Mimi messages are one-way and cannot be edited.';
  end if;
  return new;
end;
$$;
drop trigger if exists mimi_inbox_guard_update on public.mimi_inbox_messages;
create trigger mimi_inbox_guard_update before update on public.mimi_inbox_messages
  for each row execute function private.guard_mimi_inbox_update();
revoke all on function private.guard_mimi_inbox_update() from public, anon, authenticated;


-- The official Mimi profile is a one-way announcement account, never a member-to-member DM target.
create or replace function private.is_mimi_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.mimi_official_accounts
    where singleton_id = 1 and profile_id = p_profile_id
  );
$$;
revoke all on function private.is_mimi_profile(uuid) from public, anon;
grant execute on function private.is_mimi_profile(uuid) to authenticated;

create or replace function public.get_mimi_profile_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select profile_id from private.mimi_official_accounts where singleton_id = 1;
$$;
revoke all on function public.get_mimi_profile_id() from public, anon;
grant execute on function public.get_mimi_profile_id() to authenticated;

drop policy if exists "mutual followers can read their messages" on public.direct_messages;
create policy "mutual followers can read their messages" on public.direct_messages
  for select to authenticated using (
    (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()))
    and exists (select 1 from public.follows f where f.follower_id = sender_id and f.following_id = recipient_id)
    and exists (select 1 from public.follows f where f.follower_id = recipient_id and f.following_id = sender_id)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = sender_id and b.blocked_id = recipient_id)
         or (b.blocker_id = recipient_id and b.blocked_id = sender_id)
    )
    and not private.is_mimi_profile(sender_id)
    and not private.is_mimi_profile(recipient_id)
    and not ((sender_id = (select auth.uid()) and deleted_by_sender)
          or (recipient_id = (select auth.uid()) and deleted_by_recipient))
  );

drop policy if exists "only mutual followers can send messages" on public.direct_messages;
create policy "only mutual followers can send messages" on public.direct_messages
  for insert to authenticated with check (
    sender_id = (select auth.uid())
    and exists (select 1 from public.follows f where f.follower_id = sender_id and f.following_id = recipient_id)
    and exists (select 1 from public.follows f where f.follower_id = recipient_id and f.following_id = sender_id)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = sender_id and b.blocked_id = recipient_id)
         or (b.blocker_id = recipient_id and b.blocked_id = sender_id)
    )
    and not private.is_mimi_profile(sender_id)
    and not private.is_mimi_profile(recipient_id)
  );
