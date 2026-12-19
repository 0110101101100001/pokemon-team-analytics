import { useEffect, useMemo, useState } from 'react';
import { fetchChampionsRoster } from '../services/championsMeta';
import { legalIdsOf } from '../utils/teamRules';

/**
 * Ids das entradas da `pool` no roster legal do formato do Champions `formatId`.
 * { ids: Set (vazio enquanto carrega, sem formato ou se falhar), status: 'idle' | 'loading' | 'ready' | 'empty' | 'error' }.
 */
export function useChampionsRoster(formatId, pool) {
  const [roster, setRoster] = useState({ formatId: null, rows: [], failed: false });

  useEffect(() => {
    if (!formatId) return undefined;
    let active = true;
    fetchChampionsRoster(formatId)
      .then((rows) => { if (active) setRoster({ formatId, rows, failed: false }); })
      .catch(() => { if (active) setRoster({ formatId, rows: [], failed: true }); });
    return () => { active = false; };
  }, [formatId]);

  return useMemo(() => {
    if (!formatId) return { ids: new Set(), status: 'idle' };
    if (roster.formatId !== formatId) return { ids: new Set(), status: 'loading' };
    if (roster.failed) return { ids: new Set(), status: 'error' };
    if (roster.rows.length === 0) return { ids: new Set(), status: 'empty' };
    return { ids: legalIdsOf(pool, roster.rows), status: 'ready' };
  }, [formatId, roster, pool]);
}
