-- Pokémon Champions: times de torneio do Limitless no lugar dos do Pikalytics, e builds calculadas desses times no
-- lugar das builds do Pikalytics. O Pikalytics fica só com uso, win rate, brought e lead (champions_usage_snapshots).

-- Torneios importados do Limitless. O id é o do Limitless; reimportar não duplica.
create table public.champions_tournaments (
  id text primary key,
  format_id text not null references public.champions_formats (id) on delete cascade,
  name text not null,
  date timestamptz not null,
  players integer not null check (players >= 0),
  mode text,
  organizer text,
  url text not null,
  imported_at timestamptz not null default now()
);

create index idx_champions_tournaments_format_date on public.champions_tournaments (format_id, date desc);

-- Times: um por jogador por torneio, com os 6 sets da lista pública. score e top_rank são recalculados pelo job
-- semanal (top_rank nulo: fora dos 200 melhores da janela de 28 dias).
drop table public.champions_teams;
create table public.champions_teams (
  tournament_id text not null references public.champions_tournaments (id) on delete cascade,
  player_id text not null,
  format_id text not null references public.champions_formats (id) on delete cascade,
  player_name text,
  country text,
  "placing" integer check ("placing" > 0), -- placing é palavra reservada no Postgres; o PostgREST já põe aspas
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  ties integer not null default 0 check (ties >= 0),
  pokemon jsonb not null,
  archetypes text[] not null default '{}',
  score numeric(8, 4),
  top_rank integer check (top_rank > 0),
  source_url text not null,
  unique (tournament_id, player_id)
);

create index idx_champions_teams_format_rank on public.champions_teams (format_id, top_rank);

-- Builds calculadas dos times da janela, recalculadas a cada execução. Guarda as que têm 5+ times: a aba Uso mostra
-- as de 30+ e a ficha, as 3 mais usadas de cada forma. Os pontos vêm do spread mais usado no Smogon com a natureza
-- da build; points_format e points_month dizem de onde (outra regulation, quando a vigente ainda não tem dados).
drop table public.champions_builds;
create table public.champions_builds (
  format_id text not null references public.champions_formats (id) on delete cascade,
  computed_at timestamptz not null,
  species text not null,
  form text not null,
  types text[] not null default '{}',
  mega boolean not null default false,
  item text,
  ability text,
  moves text[] not null,
  teams integer not null,
  species_teams integer not null,
  share_of_species numeric(5, 2) not null,
  wins integer not null,
  losses integer not null,
  win_rate numeric(5, 2),
  win_delta numeric(6, 2),
  nature text,
  nature_share numeric(5, 2),
  points jsonb,
  points_format text,
  points_month text,
  partners jsonb not null default '[]',
  super_effective text[] not null default '{}',
  resisted text[] not null default '{}',
  targets integer not null,
  tier text check (tier in ('S', 'A', 'B', 'C', 'D'))
);

create index idx_champions_builds_format on public.champions_builds (format_id, teams desc);
create index idx_champions_builds_species on public.champions_builds (format_id, species);

-- Resumo da aba Times por formato: top 200 (ordem e score), arquétipos, pares, núcleos e destaques.
create table public.champions_team_summary (
  format_id text primary key references public.champions_formats (id) on delete cascade,
  computed_at timestamptz not null,
  payload jsonb not null
);

alter table public.champions_tournaments enable row level security;
alter table public.champions_teams enable row level security;
alter table public.champions_builds enable row level security;
alter table public.champions_team_summary enable row level security;

create policy "champions_tournaments_public_read" on public.champions_tournaments
  for select to anon, authenticated using (true);
create policy "champions_teams_public_read" on public.champions_teams
  for select to anon, authenticated using (true);
create policy "champions_builds_public_read" on public.champions_builds
  for select to anon, authenticated using (true);
create policy "champions_team_summary_public_read" on public.champions_team_summary
  for select to anon, authenticated using (true);

grant select on public.champions_tournaments, public.champions_teams, public.champions_builds,
  public.champions_team_summary to anon, authenticated;
grant select, insert, update, delete on public.champions_tournaments, public.champions_teams, public.champions_builds,
  public.champions_team_summary to service_role;
