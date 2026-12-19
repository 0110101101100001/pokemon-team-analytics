-- Pokémon Champions, dados semanais do Pikalytics: tier list (uso, win rate, brought, lead), builds por Pokémon e
-- os campos novos dos times de torneio. Os snapshots nunca são sobrescritos: o histórico gera as tendências.

-- Uma linha por Pokémon por snapshot do tier list. snapshot_date é a data de atualização que o Pikalytics publica.
create table public.champions_usage_snapshots (
  format_id text not null references public.champions_formats (id) on delete cascade,
  snapshot_date date not null,
  week_label text,
  rank integer not null check (rank > 0),
  pokemon text not null,
  tier_letter text not null check (tier_letter in ('S', 'A', 'B', 'C', 'D')),
  usage_pct numeric(5, 2) not null check (usage_pct between 0 and 100),
  win_rate_pct numeric(5, 2) check (win_rate_pct between 0 and 100),
  brought_pct numeric(5, 2) check (brought_pct between 0 and 100),
  lead_pct numeric(5, 2) check (lead_pct between 0 and 100),
  unique (format_id, snapshot_date, pokemon)
);

create index idx_champions_usage_snapshots_format_date on public.champions_usage_snapshots (format_id, snapshot_date desc);

-- Builds mais comuns de cada Pokémon nas listas de times de torneio (até 3 por Pokémon e snapshot).
create table public.champions_builds (
  format_id text not null references public.champions_formats (id) on delete cascade,
  snapshot_date date not null,
  pokemon text not null,
  rank integer not null check (rank between 1 and 3),
  share_pct numeric(5, 2) not null check (share_pct between 0 and 100),
  teams integer,
  item text,
  ability text,
  moves text[] not null default '{}',
  unique (format_id, snapshot_date, pokemon, rank)
);

-- Times de torneio: campanha separada em vitórias e derrotas e o link da lista de times no Limitless.
alter table public.champions_teams
  add column wins integer check (wins >= 0),
  add column losses integer check (losses >= 0),
  add column event_url text;

alter table public.champions_usage_snapshots enable row level security;
alter table public.champions_builds enable row level security;

create policy "champions_usage_snapshots_public_read" on public.champions_usage_snapshots
  for select to anon, authenticated using (true);
create policy "champions_builds_public_read" on public.champions_builds
  for select to anon, authenticated using (true);

grant select on public.champions_usage_snapshots, public.champions_builds to anon, authenticated;
grant select, insert, update, delete on public.champions_usage_snapshots, public.champions_builds to service_role;
