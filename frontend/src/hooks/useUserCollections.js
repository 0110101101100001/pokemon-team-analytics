import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HISTORY_LIMIT, addFavorite, clearHistory as clearRemoteHistory, fetchFavorites, fetchHistory,
  recordView as recordRemoteView, removeFavorite,
} from '../services/userData';

const EMPTY = [];

/*
  Sem login, favoritos e histórico ficam no navegador (localStorage). Ao entrar, o que estava guardado aqui sobe para
  a conta (o login só sincroniza) e o armazenamento local é limpo. Qualquer falha do armazenamento (aba anônima,
  cota) só faz a coleção valer até fechar a aba.
*/
const LOCAL_KEY = 'smearglepedia-visitor-collections';

function readLocal() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(LOCAL_KEY) ?? 'null');
    return {
      favorites: Array.isArray(raw?.favorites) ? raw.favorites.filter((name) => typeof name === 'string') : EMPTY,
      history: Array.isArray(raw?.history) ? raw.history.filter((visit) => typeof visit?.name === 'string') : EMPTY,
    };
  } catch {
    return { favorites: EMPTY, history: EMPTY };
  }
}

function writeLocal(collections) {
  try {
    if (!collections.favorites.length && !collections.history.length) window.localStorage.removeItem(LOCAL_KEY);
    else window.localStorage.setItem(LOCAL_KEY, JSON.stringify(collections));
  } catch {
    // Sem armazenamento: a coleção vale só nesta aba.
  }
}

/** Sobe para a conta o que o visitante guardou no navegador; devolve as listas juntas (as da conta na frente). */
async function syncLocal(userId, remoteFavorites, remoteHistory) {
  const local = readLocal();
  if (!local.favorites.length && !local.history.length) return { favorites: remoteFavorites, history: remoteHistory };
  const missing = local.favorites.filter((name) => !remoteFavorites.includes(name));
  // O histórico sobe do mais antigo ao mais recente, para a ordem da conta ficar igual à do navegador.
  await Promise.allSettled([
    ...missing.map((name) => addFavorite(userId, name)),
    ...[...local.history].reverse().map((visit) => recordRemoteView(userId, visit.name)),
  ]);
  writeLocal({ favorites: EMPTY, history: EMPTY });
  const seen = new Set(local.history.map((visit) => visit.name));
  return {
    favorites: [...missing, ...remoteFavorites],
    history: [...local.history, ...remoteHistory.filter((visit) => !seen.has(visit.name))].slice(0, HISTORY_LIMIT),
  };
}

/**
 * Favoritos e histórico: da conta com login, do navegador sem ele.
 * `status`: 'loading' | 'ready' | 'error' (falha ao carregar). 'signed-out' não aparece mais: o visitante tem as
 * coleções no navegador.
 * `error`: mensagem da última ação que falhou (favoritar, limpar), ou null.
 * As ações atualizam a tela na hora e desfazem a mudança se o Supabase recusar.
 */
export function useUserCollections(session) {
  const userId = session?.user?.id ?? null;
  const [favorites, setFavorites] = useState(EMPTY);
  const [history, setHistory] = useState(EMPTY);
  const [status, setStatus] = useState(userId ? 'loading' : 'ready');
  const [error, setError] = useState(null);
  // Sobe a cada "Tentar de novo" depois de uma falha: refaz a carga.
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;

  useEffect(() => {
    setFavorites(EMPTY);
    setHistory(EMPTY);
    setError(null);
    if (!userId) {
      const local = readLocal();
      setFavorites(local.favorites);
      setHistory(local.history);
      setStatus('ready');
      return undefined;
    }

    let active = true;
    setStatus('loading');
    Promise.all([fetchFavorites(userId), fetchHistory(userId)])
      .then(([remoteFavorites, remoteHistory]) => syncLocal(userId, remoteFavorites, remoteHistory))
      .then(({ favorites: favoriteNames, history: visits }) => {
        if (!active) return;
        setFavorites(favoriteNames);
        setHistory(visits);
        setStatus('ready');
      })
      .catch((loadError) => {
        console.warn('Favoritos e histórico indisponíveis:', loadError);
        if (active) setStatus('error');
      });
    return () => { active = false; };
  }, [userId, attempt]);

  // Sem login, cada mudança vai para o navegador junto com o estado.
  const historyRef = useRef(history);
  historyRef.current = history;
  const saveLocal = useCallback((changes) => {
    writeLocal({ favorites: favoritesRef.current, history: historyRef.current, ...changes });
  }, []);

  const toggleFavorite = useCallback(async (name) => {
    const wasFavorite = favoritesRef.current.includes(name);
    const without = (list) => list.filter((item) => item !== name);
    if (!userId) {
      const next = wasFavorite ? without(favoritesRef.current) : [name, ...without(favoritesRef.current)];
      setFavorites(next);
      saveLocal({ favorites: next });
      return;
    }
    setError(null);
    setFavorites((current) => (wasFavorite ? without(current) : [name, ...without(current)]));
    try {
      await (wasFavorite ? removeFavorite : addFavorite)(userId, name);
    } catch (actionError) {
      console.warn('Falha ao atualizar favorito:', actionError);
      setFavorites((current) => (wasFavorite ? [name, ...without(current)] : without(current)));
      setError('Não foi possível atualizar o favorito. Tente de novo.');
    }
  }, [userId, saveLocal]);

  // Silencioso: uma falha ao registrar a visita não interrompe a abertura da ficha.
  const recordView = useCallback((name) => {
    const next = [
      { name, viewedAt: new Date().toISOString() },
      ...historyRef.current.filter((visit) => visit.name !== name),
    ].slice(0, HISTORY_LIMIT);
    setHistory(next);
    if (!userId) {
      saveLocal({ history: next });
      return;
    }
    recordRemoteView(userId, name).catch((viewError) => console.warn('Visita não registrada:', viewError));
  }, [userId, saveLocal]);

  const clearHistory = useCallback(async () => {
    if (!userId) {
      setHistory(EMPTY);
      saveLocal({ history: EMPTY });
      return;
    }
    const previous = history;
    setError(null);
    setHistory(EMPTY);
    try {
      await clearRemoteHistory(userId);
    } catch (actionError) {
      console.warn('Falha ao limpar o histórico:', actionError);
      setHistory(previous);
      setError('Não foi possível limpar o histórico. Tente de novo.');
    }
  }, [userId, history, saveLocal]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  // Objeto estável entre renderizações: o header (memo) recebe a coleção inteira para as Configurações da conta.
  return useMemo(
    () => ({ status, error, favorites, favoriteSet, history, toggleFavorite, recordView, clearHistory, retry }),
    [status, error, favorites, favoriteSet, history, toggleFavorite, recordView, clearHistory, retry],
  );
}
