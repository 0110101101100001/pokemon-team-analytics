-- Sua altura (Configurações da conta → Perfil), em cm: a silhueta da escala de altura na ficha passa a medir isso.
-- Nula, vale a altura de referência da silhueta (Red 1,70 m, Leaf 1,60 m).
-- "Abrir na fêmea" (Preferências → Sprites): a ficha começa na fêmea quando o sprite dela é diferente.
alter table public.user_settings
  add column height_cm smallint
    constraint user_settings_height_cm_check check (height_cm between 50 and 250),
  add column female_sprites boolean not null default false;
