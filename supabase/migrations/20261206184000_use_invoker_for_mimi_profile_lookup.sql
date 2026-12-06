-- Keep Mimi profile lookup under the caller's privileges.
grant select on private.mimi_official_accounts to authenticated;

create or replace function public.get_mimi_profile_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $mimi_lookup$
  select profile_id from private.mimi_official_accounts
  where singleton_id = 1 and auth.uid() is not null;
$mimi_lookup$;
