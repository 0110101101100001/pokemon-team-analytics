-- Pokémon Champions: formatos, roster legal, times de torneio e win rate, ao lado das estatísticas da Smogon.
-- Leitura pública nas tabelas de dados; só a service role (scrapers) escreve. Tabelas novas não herdam grants
-- de anon/authenticated/service_role neste projeto, por isso os grants vão explícitos.

-- smogon_stats: o jogo de cada linha. Os formatos do Champions entram no campo tier (ex. gen9championsvgc2026regmc).
alter table public.smogon_stats
  add column game text not null default 'sv',
  add constraint smogon_stats_game check (game in ('sv', 'champions'));

create table public.champions_formats (
  id text primary key,
  label text not null,
  regulation text not null,
  mode text not null check (mode in ('singles', 'doubles')),
  active boolean not null default false,
  start_date date,
  end_date date
);

-- Roster legal de cada formato, segundo o mod champions do Pokémon Showdown e a banlist do formato.
create table public.champions_roster (
  format_id text not null references public.champions_formats (id) on delete cascade,
  pokemon text not null,
  mega_capable boolean not null default false,
  unique (format_id, pokemon)
);

-- Times de torneio (Pikalytics). pokemon: [{name, item, ability, moves[], spread}]; hoje só name vem preenchido.
create table public.champions_teams (
  id bigint generated always as identity primary key,
  format_id text not null references public.champions_formats (id) on delete cascade,
  date date,
  placement integer,
  record text,
  player text,
  event text not null,
  pokemon jsonb not null check (jsonb_typeof(pokemon) = 'array'),
  source_url text,
  unique (format_id, event, player)
);

-- Win rate do Pikalytics, em tabela própria: vem de outra fonte, cobre só os mais usados e é atualizado em outra
-- etapa do workflow, então não divide linha com os dados do Smogon.
create table public.champions_win_rates (
  format_id text not null references public.champions_formats (id) on delete cascade,
  pokemon text not null,
  date_month date not null,
  win_rate numeric(6, 3) not null check (win_rate between 0 and 100),
  wins integer,
  losses integer,
  unique (format_id, pokemon, date_month)
);

create index idx_champions_teams_format_date on public.champions_teams (format_id, date desc);

alter table public.champions_formats enable row level security;
alter table public.champions_roster enable row level security;
alter table public.champions_teams enable row level security;
alter table public.champions_win_rates enable row level security;

create policy "champions_formats_public_read" on public.champions_formats for select to anon, authenticated using (true);
create policy "champions_roster_public_read" on public.champions_roster for select to anon, authenticated using (true);
create policy "champions_teams_public_read" on public.champions_teams for select to anon, authenticated using (true);
create policy "champions_win_rates_public_read" on public.champions_win_rates for select to anon, authenticated using (true);

grant select on public.champions_formats, public.champions_roster, public.champions_teams, public.champions_win_rates
  to anon, authenticated;
grant select, insert, update, delete on public.champions_formats, public.champions_roster, public.champions_teams,
  public.champions_win_rates to service_role;

-- teams: cada time é da Smogon ou do Champions (com o formato), escolhido na criação e fixo depois.
alter table public.teams
  add column ruleset text not null default 'smogon',
  add column format_id text references public.champions_formats (id),
  add constraint teams_ruleset check (
    (ruleset = 'smogon' and format_id is null) or (ruleset = 'champions' and format_id is not null)
  );

create function public.teams_keep_ruleset() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.ruleset is distinct from old.ruleset or new.format_id is distinct from old.format_id then
    raise exception 'o ruleset e o formato de um time não mudam depois de criado';
  end if;
  return new;
end $$;

create trigger teams_keep_ruleset before update on public.teams
  for each row execute function public.teams_keep_ruleset();

revoke execute on function public.teams_keep_ruleset() from public, anon, authenticated;
