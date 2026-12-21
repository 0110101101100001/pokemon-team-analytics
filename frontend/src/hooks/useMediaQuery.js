import { useCallback, useSyncExternalStore } from 'react';

/** Se a media query casa agora (fora do React: no clique, na medida). */
export const matchesMedia = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);

/** Se a media query casa, atualizado quando a tela muda. No servidor e nos testes sem matchMedia, false. */
export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const list = window.matchMedia?.(query);
    list?.addEventListener?.('change', onChange);
    return () => list?.removeEventListener?.('change', onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => matchesMedia(query), () => false);
}
