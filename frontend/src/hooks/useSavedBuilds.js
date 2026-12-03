import { useEffect, useRef, useState } from 'react';
import { fetchBuilds } from '../services/userBuilds';

/**
 * As builds da conta (a página mais recente, até 50), só quando a aba é aberta. Cada conta é buscada uma vez; a busca
 * não depende do próprio estado, senão marcar "carregando" a cancelaria.
 */
export function useSavedBuilds(userId, active) {
  const [state, setState] = useState({ userId: null, status: 'idle', rows: [] });
  const requested = useRef(null);
  useEffect(() => {
    if (!active || !userId || requested.current === userId) return;
    requested.current = userId;
    setState({ userId, status: 'loading', rows: [] });
    fetchBuilds(userId)
      .then(({ rows }) => {
        if (requested.current === userId) setState({ userId, status: 'ready', rows });
      })
      .catch(() => {
        if (requested.current !== userId) return;
        // Erro: a próxima abertura da aba tenta de novo.
        requested.current = null;
        setState({ userId, status: 'error', rows: [] });
      });
  }, [active, userId]);
  return userId && state.userId === userId ? state : { userId, status: 'idle', rows: [] };
}
