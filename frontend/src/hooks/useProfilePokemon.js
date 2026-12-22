import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { saveProfile } from '../services/userProfile';
import { isProfileIconStyle, isProfilePokemonId } from '../utils/profilePokemon';
import { removeStored } from '../utils/browserStorage';
import { DEFAULT_PROFILE, profileQuery } from './accountQueries';

// Chaves de versões anteriores, quando o visitante também escolhia o ícone neste navegador.
const OLD_KEYS = ['smearglepedia:avatar', 'smearglepedia:profile-pokemon'];
const SAVE_DELAY_MS = 400;

/**
 * O Pokémon do perfil e o estilo do ícone (arte oficial ou sprite 2D). Só a conta escolhe: o visitante fica sempre com
 * o padrão. A escolha aparece na hora; a gravação espera 400ms de calma (cliques seguidos viram uma gravação só), as
 * gravações saem uma de cada vez e, se a última falhar, o avatar volta ao último valor salvo.
 * Devolve [id, escolher, status, estilo, escolherEstilo]; o id é null enquanto a conta carrega, para não mostrar o
 * Pokémon de outra pessoa. `status` acompanha a última escolha: 'idle', 'saving', 'saved' ou 'error'.
 */
export function useProfilePokemon(userId, onSaveError) {
  const { data, isError } = useQuery(profileQuery(userId), queryClient);
  const [status, setStatus] = useState('idle');
  const saved = useRef(null); // o último valor confirmado pelo banco, desde a primeira escolha
  const timer = useRef(0);
  const queue = useRef(Promise.resolve());
  const ticket = useRef(0);
  const currentUser = useRef(userId);
  currentUser.current = userId;
  const onSaveErrorRef = useRef(onSaveError);
  onSaveErrorRef.current = onSaveError;

  useEffect(() => OLD_KEYS.forEach(removeStored), []);

  // Trocar de conta (ou sair) descarta a gravação que ainda esperava o debounce e as respostas atrasadas.
  useEffect(() => () => {
    clearTimeout(timer.current);
    ticket.current += 1;
    saved.current = null;
    setStatus('idle');
  }, [userId]);

  const commit = useCallback(async (patch) => {
    if (!userId) return;
    const query = profileQuery(userId);
    // Uma escolha feita antes de o perfil chegar espera por ele: já gravada, poria o padrão no lugar do que está salvo.
    if (queryClient.getQueryState(query.queryKey)?.status === 'pending') {
      await queryClient.ensureQueryData(query).catch(() => {});
      if (currentUser.current !== userId) return;
    }
    // Lido do cache, e não do render: duas escolhas seguidas somam.
    const current = queryClient.getQueryData(query.queryKey) ?? DEFAULT_PROFILE;
    saved.current ??= current;
    const next = { ...current, ...patch };
    queryClient.setQueryData(query.queryKey, next);
    setStatus('saving');
    clearTimeout(timer.current);
    const mine = ++ticket.current;
    timer.current = setTimeout(() => {
      queue.current = queue.current.then(() => saveProfile(userId, { pokemonId: next.id, iconStyle: next.style }).then(
        () => {
          if (currentUser.current !== userId) return;
          saved.current = next;
          if (mine === ticket.current) setStatus('saved');
        },
        (error) => {
          console.warn('Avatar não salvo:', error);
          // Só a última escolha reverte; se houver outra a caminho, ela decide.
          if (mine !== ticket.current) return;
          queryClient.setQueryData(query.queryKey, saved.current);
          setStatus('error');
          onSaveErrorRef.current?.('Não foi possível salvar seu ícone. Voltamos ao anterior.');
        },
      ));
    }, SAVE_DELAY_MS);
  }, [userId]);

  const choose = useCallback((id) => {
    if (isProfilePokemonId(id)) commit({ id });
  }, [commit]);
  const chooseStyle = useCallback((style) => {
    if (isProfileIconStyle(style)) commit({ style });
  }, [commit]);

  const profile = data ?? (userId && !isError ? null : DEFAULT_PROFILE);
  return [profile?.id ?? null, choose, status, profile?.style ?? DEFAULT_PROFILE.style, chooseStyle];
}
