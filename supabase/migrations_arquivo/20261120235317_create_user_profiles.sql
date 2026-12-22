create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  avatar_pokemon_id integer check (avatar_pokemon_id > 0),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "Usuários podem ver o próprio perfil"
  on public.user_profiles for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Usuários podem criar o próprio perfil"
  on public.user_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Usuários podem atualizar o próprio perfil"
  on public.user_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_profiles to authenticated;
