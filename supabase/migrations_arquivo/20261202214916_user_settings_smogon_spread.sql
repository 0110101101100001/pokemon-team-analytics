-- Preferência "EVs dos Pokémon novos": opção do spread mais usado nas estatísticas da Smogon.

alter table public.user_settings
  drop constraint user_settings_default_spread_check,
  add constraint user_settings_default_spread_check check (default_spread in ('none', 'offense', 'bulk', 'smogon'));
