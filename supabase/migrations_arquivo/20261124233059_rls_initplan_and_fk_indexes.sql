alter policy "Usuários podem deletar seus próprios times" on public.teams using ((select auth.uid()) = user_id);
alter policy "Usuários podem criar seus próprios times" on public.teams with check ((select auth.uid()) = user_id);
alter policy "Usuários podem ver seus próprios times" on public.teams using ((select auth.uid()) = user_id);
alter policy "Usuários podem atualizar seus próprios times" on public.teams using ((select auth.uid()) = user_id);

alter policy "Utilizadores podem remover favoritos" on public.user_favorites using ((select auth.uid()) = user_id);
alter policy "Utilizadores podem adicionar favoritos" on public.user_favorites with check ((select auth.uid()) = user_id);
alter policy "Utilizadores podem ver os próprios favoritos" on public.user_favorites using ((select auth.uid()) = user_id);

alter policy "Utilizadores podem limpar o próprio histórico" on public.user_history using ((select auth.uid()) = user_id);
alter policy "Utilizadores podem inserir no próprio histórico" on public.user_history with check ((select auth.uid()) = user_id);
alter policy "Utilizadores podem ver o próprio histórico" on public.user_history using ((select auth.uid()) = user_id);

alter policy "Utilizadores podem criar o próprio perfil" on public.user_profiles with check ((select auth.uid()) = user_id);
alter policy "Utilizadores podem ver o próprio perfil" on public.user_profiles using ((select auth.uid()) = user_id);
alter policy "Utilizadores podem atualizar o próprio perfil" on public.user_profiles using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create index if not exists teams_user_id_idx on public.teams (user_id);
create index if not exists user_history_user_id_idx on public.user_history (user_id);
