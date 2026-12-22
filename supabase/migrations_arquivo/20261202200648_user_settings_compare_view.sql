-- Preferência "Atributos no Comparar" (Configurações da conta → Preferências): barras, como sempre foi, ou o hexágono.

alter table public.user_settings
  add column compare_view text not null default 'bars'
    constraint user_settings_compare_view_check check (compare_view in ('bars', 'hexagon'));
