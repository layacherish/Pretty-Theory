alter table public.founding_members
  add column if not exists email_updates_opt_in boolean not null default false;

alter table public.founding_members
  add column if not exists consent_at timestamptz;

alter table public.founding_members
  add constraint founding_members_consent_timestamp_check
  check (email_updates_opt_in = false or consent_at is not null);

create unique index if not exists founding_members_email_lower_unique
  on public.founding_members (lower(email));

drop policy if exists "public can join founding list" on public.founding_members;

create policy "public can join founding list with consent"
  on public.founding_members
  for insert
  to anon
  with check (
    char_length(email) >= 5
    and char_length(email) <= 254
    and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    and source = 'website'
    and email_updates_opt_in is true
    and consent_at is not null
  );
