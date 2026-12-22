create table public.user_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  pokemon_name text not null check (char_length(pokemon_name) between 1 and 60),
  build jsonb not null check (jsonb_typeof(build) = 'object' and pg_column_size(build) < 4096),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_builds_user_idx on public.user_builds (user_id, created_at desc);
alter table public.user_builds enable row level security;
revoke all on public.user_builds from public, anon, authenticated;
grant select, insert, update, delete on public.user_builds to authenticated;
create policy user_builds_select on public.user_builds for select to authenticated using ((select auth.uid()) = user_id);
create policy user_builds_insert on public.user_builds for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_builds_update on public.user_builds for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy user_builds_delete on public.user_builds for delete to authenticated using ((select auth.uid()) = user_id);
create trigger user_builds_set_updated_at before update on public.user_builds for each row execute function public.set_updated_at();
create or replace function public.enforce_user_builds_limit() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.user_builds where user_id = new.user_id) >= 200 then
    raise exception 'limite de 200 builds atingido';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_user_builds_limit() from public, anon, authenticated;
create trigger user_builds_limit before insert on public.user_builds for each row execute function public.enforce_user_builds_limit();
