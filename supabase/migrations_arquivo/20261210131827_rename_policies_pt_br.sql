-- Nomes das políticas em pt-BR: "Utilizadores podem…" (pt-PT) vira "Usuários podem…". Só o nome muda; as regras ficam iguais.
alter policy "Utilizadores podem adicionar favoritos" on public.user_favorites rename to "Usuários podem adicionar favoritos";
alter policy "Utilizadores podem remover favoritos" on public.user_favorites rename to "Usuários podem remover favoritos";
alter policy "Utilizadores podem ver os próprios favoritos" on public.user_favorites rename to "Usuários podem ver os próprios favoritos";
alter policy "Utilizadores podem inserir no próprio histórico" on public.user_history rename to "Usuários podem inserir no próprio histórico";
alter policy "Utilizadores podem limpar o próprio histórico" on public.user_history rename to "Usuários podem limpar o próprio histórico";
alter policy "Utilizadores podem ver o próprio histórico" on public.user_history rename to "Usuários podem ver o próprio histórico";
alter policy "Utilizadores podem atualizar o próprio perfil" on public.user_profiles rename to "Usuários podem atualizar o próprio perfil";
alter policy "Utilizadores podem criar o próprio perfil" on public.user_profiles rename to "Usuários podem criar o próprio perfil";
alter policy "Utilizadores podem ver o próprio perfil" on public.user_profiles rename to "Usuários podem ver o próprio perfil";
