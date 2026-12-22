revoke all on table public.user_profiles from anon;
revoke all on table public.user_profiles from public;
grant select, insert, update on table public.user_profiles to authenticated;
