-- "Excluir conta" (Configurações da conta → Meus dados → Zona de perigo). O navegador não pode apagar usuários do
-- Auth; esta função apaga só a conta de quem chama (auth.uid()). As tabelas do site (teams, user_builds,
-- user_favorites, user_history, user_profiles, user_settings) têm on delete cascade em auth.users e saem junto.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sem sessão' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
