import { useEffect, useRef } from 'react';
import { useHashRoute } from './useHashPath';
import { formatHash, navigateHash, parseHash } from '../navigation/hashRoute';

/**
 * Lê o parâmetro `name` do endereço uma vez e o tira de lá (sem entrada no histórico), para um recarregamento não
 * repetir a ação. Vale também quando a seção já está aberta e o endereço muda.
 */
export function useConsumeHashParam(name, onValue) {
  const value = useHashRoute().params.get(name);
  const latest = useRef(onValue);
  latest.current = onValue;
  useEffect(() => {
    if (value == null) return;
    const { segments, params } = parseHash(window.location.hash);
    params.delete(name);
    navigateHash(formatHash(segments, params), { replace: true });
    latest.current(value);
  }, [name, value]);
}
