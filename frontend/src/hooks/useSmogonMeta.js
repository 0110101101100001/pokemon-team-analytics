import { useDeferredValue, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { fetchSmogonMeta } from '../services/smogonMeta';
import { buildMeta } from '../utils/metaScore';

/** Linhas de uso do `tier` no mês mais recente, para o useQuery. */
export const smogonMetaQuery = (tier) => ({ queryKey: ['smogon-meta', tier], queryFn: () => fetchSmogonMeta(tier), retry: false });

/**
 * Dados da Smogon do `tier` ligados às entradas da `pool`.
 * `status`: 'loading' enquanto a consulta não volta, 'ready' com `meta` montado,
 * 'unavailable' se a consulta falhou ou o tier não tem linhas (aí `meta` é null).
 */
export function useSmogonMeta(pool, tier = 'gen9ou') {
  const deferredPool = useDeferredValue(pool);
  const { data: rows = null, isError: failed } = useQuery(smogonMetaQuery(tier), queryClient);

  const meta = useMemo(
    () => (rows?.length ? buildMeta(rows, deferredPool) : null),
    [rows, deferredPool],
  );

  const status = meta ? 'ready' : failed || rows ? 'unavailable' : 'loading';
  return { meta, status, pool: deferredPool };
}
