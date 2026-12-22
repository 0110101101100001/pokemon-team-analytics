-- Preferências → Sprites → "HOME": o modelo 3D parado do Pokémon HOME no alto da ficha.
alter table public.user_settings drop constraint user_settings_sprite_style;
alter table public.user_settings
  add constraint user_settings_sprite_style check (sprite_style in ('2d', '2d-animated', '3d-animated', 'home', 'static'));
