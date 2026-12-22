-- Mais preferências (Configurações da conta → Preferências). Os padrões mantêm o site como era.
-- pokedex_sort, pokedex_view e default_dex_game nulos: a Pokédex lembra a última escolha do navegador e abre na Nacional.

alter table public.user_settings
  add column compare_tier text not null default 'gen9ou'
    constraint user_settings_compare_tier_check check (compare_tier ~ '^gen9[a-z0-9]+$'),
  add column pokedex_sort text
    constraint user_settings_pokedex_sort_check check (pokedex_sort in (
      'number', 'name', 'name-desc', 'total', 'hp', 'attack', 'defense', 'sp-attack', 'sp-defense', 'speed'
    )),
  add column pokedex_view text
    constraint user_settings_pokedex_view_check check (pokedex_view in ('grid', 'list')),
  add column default_dex_game text
    constraint user_settings_default_dex_game_check check (char_length(default_dex_game) <= 60),
  add column sheet_tab text not null default 'overview'
    constraint user_settings_sheet_tab_check check (sheet_tab in ('overview', 'competitive', 'moves', 'builds')),
  add column units text not null default 'metric'
    constraint user_settings_units_check check (units in ('metric', 'imperial')),
  add column damage_display text not null default 'percent'
    constraint user_settings_damage_display_check check (damage_display in ('percent', 'hp')),
  add column default_spread text not null default 'none'
    constraint user_settings_default_spread_check check (default_spread in ('none', 'offense', 'bulk')),
  add column high_contrast boolean not null default false;
