-- Preferências → Ficha → "Jogo da aba Golpes": o jogo em que a aba abre (valor de utils/moveGames.js). Nulo, ou um
-- jogo em que o Pokémon não está, abre no mais recente.
-- Preferências → Pokédex → "Sprite da grade": pixel art (padrão), arte oficial ou HOME.
alter table public.user_settings
  add column moves_game text
    constraint user_settings_moves_game_check check (char_length(moves_game) <= 60),
  add column grid_sprite_style text not null default '2d'
    constraint user_settings_grid_sprite_style_check check (grid_sprite_style in ('2d', 'official', 'home'));
