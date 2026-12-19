import { useEffect, useState } from 'react';
import { fetchChampionsFormats } from '../services/championsMeta';

/**
 * Formatos do Pokémon Champions com dados, carregados só quando `enabled` (o modo Champions foi escolhido).
 * { formats: null enquanto carrega, [] sem dados importados; error }.
 */
export function useChampionsFormats(enabled = true) {
  const [state, setState] = useState({ formats: null, error: false });

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    fetchChampionsFormats()
      .then((formats) => { if (active) setState({ formats, error: false }); })
      .catch(() => { if (active) setState({ formats: [], error: true }); });
    return () => { active = false; };
  }, [enabled]);

  return state;
}
