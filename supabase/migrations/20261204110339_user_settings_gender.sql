-- Sexo do perfil (Configurações da conta → Perfil): escolhe a silhueta humana da escala de altura na ficha
-- (Red ou Leaf). As contas que já existem ficam com a masculina, que era a única.
alter table public.user_settings
  add column gender text not null default 'male'
    constraint user_settings_gender_check check (gender in ('male', 'female'));
