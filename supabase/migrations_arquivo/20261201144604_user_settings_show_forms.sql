-- Preferência "Mostrar formas alternativas" (Configurações da conta → Preferências): desligada, a Pokédex mostra só
-- as 1025 espécies, sem formas regionais e alternativas. O padrão mantém a grade como era.

alter table public.user_settings
  add column show_forms boolean not null default true;
