-- As tabelas do Champions tinham só o unique. A chave primária usa as mesmas colunas, todas not null.
alter table public.champions_roster
  drop constraint champions_roster_format_id_pokemon_key,
  add constraint champions_roster_pkey primary key (format_id, pokemon);

alter table public.champions_teams
  drop constraint champions_teams_tournament_id_player_id_key,
  add constraint champions_teams_pkey primary key (tournament_id, player_id);

alter table public.champions_usage_snapshots
  drop constraint champions_usage_snapshots_format_id_snapshot_date_pokemon_key,
  add constraint champions_usage_snapshots_pkey primary key (format_id, snapshot_date, pokemon);

alter table public.champions_win_rates
  drop constraint champions_win_rates_format_id_pokemon_date_month_key,
  add constraint champions_win_rates_pkey primary key (format_id, pokemon, date_month);

-- As builds são regravadas inteiras a cada cálculo e não têm chave própria.
alter table public.champions_builds
  add column id bigint generated always as identity primary key;
