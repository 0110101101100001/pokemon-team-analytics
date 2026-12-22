import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTeamRecommendation } from '../services/api';
import { queryClient } from '../services/queryClient';
import { modelNames, modelSuggestions } from '../utils/teamModel';
import { smogonMetaQuery } from './useSmogonMeta';

const SUGGESTION_LIMIT = 5;

/**
 * Sugestões do modelo de afinidade do backend para a próxima vaga do time. A consulta só sai com `ask()`: o servidor
 * gratuito dorme, e a rota aceita 20 chamadas por minuto por conta. Se o time mudar, é preciso pedir de novo.
 * `status`: 'waiting' (dados de uso a caminho), 'noUsage' (o formato ainda não tem dados), 'noNames' (ninguém do time
 * aparece neles), 'idle', 'loading', 'error' (com `error`, a mensagem) ou 'ready' (com `suggestions`).
 */
export function useTeamModel(team, pool, { tier, champions }) {
  const usage = useQuery(smogonMetaQuery(tier), queryClient);
  const names = useMemo(() => modelNames(team, usage.data?.map((row) => row.name) ?? []), [team, usage.data]);
  const teamKey = names.join('|');
  const [askedKey, setAskedKey] = useState(null);
  const { data, error, isFetching, refetch } = useQuery(
    {
      queryKey: ['team-model', tier, teamKey],
      queryFn: () => fetchTeamRecommendation({ team: names, tier, champions }),
      enabled: names.length > 0 && askedKey === teamKey,
      retry: false,
      refetchOnReconnect: false,
    },
    queryClient,
  );
  const suggestions = useMemo(() => data && modelSuggestions(data, team, pool, SUGGESTION_LIMIT), [data, team, pool]);

  if (usage.isPending) return { status: 'waiting' };
  if (usage.isError) return { status: 'error', error: 'Os dados de uso não carregaram.', ask: usage.refetch };
  if (!usage.data.length) return { status: 'noUsage' };
  if (!names.length) return { status: 'noNames' };
  if (isFetching) return { status: 'loading' };
  if (error) return { status: 'error', error: error.message, ask: refetch };
  if (data) return { status: 'ready', suggestions };
  return { status: 'idle', ask: () => setAskedKey(teamKey) };
}
