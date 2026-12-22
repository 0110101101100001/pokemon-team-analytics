create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'smeargle'
    constraint user_settings_theme_chk
    check (theme in ('smeargle','wailord','empoleon','groudon','zoroark','chandelure')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_settings is 'Preferências de conta (tema do site etc.). Uma linha por usuário; criada no primeiro upsert.';

alter table public.user_settings enable row level security;

-- privilégios mínimos: só usuários logados, sem DELETE (a linha some por CASCADE ao excluir a conta)
revoke all on public.user_settings from public, anon, authenticated;
grant select, insert, update on public.user_settings to authenticated;

create policy "Usuário vê as próprias configurações" on public.user_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias configurações" on public.user_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário atualiza as próprias configurações" on public.user_settings
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();
