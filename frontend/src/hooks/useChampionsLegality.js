import { useEffect, useMemo, useState } from 'react';
import { fetchChampionsRoster } from '../services/championsMeta';
import { isChampions, legalIdsOf } from '../utils/teamRules';

/**
 * Ids das entradas da `pool` legais no formato do time, ou null quando o time é da Smogon (tudo vale). No Champions,
 * um Set vazio sem formato escolhido, enquanto o roster carrega ou se ele falhar: nada entra sem o roster.
 */
export function useChampionsLegality(rules, pool) {
  const formatId = isChampions(rules) ? rules.formatId : null;
  const [roster, setRoster] = useState({ formatId: null, rows: [] });

  useEffect(() => {
    if (!formatId) return undefined;
    let active = true;
    fetchChampionsRoster(formatId)
      .then((rows) => { if (active) setRoster({ formatId, rows }); })
      .catch(() => { if (active) setRoster({ formatId, rows: [] }); });
    return () => { active = false; };
  }, [formatId]);

  const champions = isChampions(rules);
  return useMemo(() => {
    if (!champions) return null;
    if (!formatId) return new Set();
    return roster.formatId === formatId ? legalIdsOf(pool, roster.rows) : new Set();
  }, [champions, formatId, roster, pool]);
}
