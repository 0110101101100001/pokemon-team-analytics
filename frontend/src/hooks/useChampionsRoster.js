import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { legalIdsOf } from '../utils/teamRules';
import { championsRosterQuery } from './championsQueries';

/**
 * Ids das entradas da `pool` no roster legal do formato do Champions `formatId`.
 * { ids: Set (vazio enquanto carrega, sem formato ou se falhar), status: 'idle' | 'loading' | 'ready' | 'empty' | 'error' }.
 */
export function useChampionsRoster(formatId, pool) {
  const { data: rows, isError } = useQuery(championsRosterQuery(formatId), queryClient);

  return useMemo(() => {
    if (rows?.length) return { ids: legalIdsOf(pool, rows), status: 'ready' };
    return { ids: new Set(), status: !formatId ? 'idle' : isError ? 'error' : rows ? 'empty' : 'loading' };
  }, [formatId, rows, isError, pool]);
}
