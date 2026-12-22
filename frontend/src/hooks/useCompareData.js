import { useQueries } from '@tanstack/react-query';
import { fetchPokemonDetail } from '../services/api';
import { queryClient } from '../services/queryClient';
import { fetchSmogonNames, fetchSmogonStats } from '../services/smogonMeta';
import { topUsage } from '../utils/compare';
import { resolveSmogonName } from '../utils/smogon';
import { toBaseStats } from '../utils/stats';

const ERROR = 'error';

const detailsFrom = (data) => ({
  stats: toBaseStats(data.stats),
  abilities: data.abilities.filter((entry) => !entry.is_hidden).map(({ ability }) => ability.name),
  hiddenAbility: data.abilities.find((entry) => entry.is_hidden)?.ability.name ?? null,
});

// { [nome]: dado | 'error' } das consultas que já voltaram; quem ainda carrega fica de fora.
function byName(names, results) {
  const out = {};
  results.forEach((result, index) => {
    if (result.status === 'success') out[names[index]] = result.data;
    else if (result.status === 'error') out[names[index]] = ERROR;
  });
  return out;
}

/**
 * Atributos base e habilidades de cada Pokémon: { [name]: { stats, abilities, hiddenAbility } | 'error' }.
 * Quem ainda carrega fica de fora. As respostas ficam no cache do serviço.
 */
export function usePokemonDetails(names) {
  return useQueries(
    {
      queries: names.map((name) => ({
        queryKey: ['pokemon-detail', name],
        queryFn: () => fetchPokemonDetail(name),
        select: detailsFrom,
      })),
      combine: (results) => byName(names, results),
    },
    queryClient,
  );
}

/**
 * Uso de cada Pokémon em um tier da Smogon, no mês mais recente dele:
 * { [name]: { usage, item, ability } | null (sem dados no tier) | 'error' }. Quem ainda carrega fica de fora.
 */
export function useSmogonUsage(entries, tier) {
  const names = entries.map((entry) => entry.name);
  return useQueries(
    {
      queries: entries.map((entry) => ({
        queryKey: ['smogon-usage', tier, entry.name],
        queryFn: async () => {
          const smogonName = resolveSmogonName(entry, await fetchSmogonNames());
          if (!smogonName) return null;
          const stats = await fetchSmogonStats(smogonName, tier);
          return stats && { usage: stats.usage_percent, item: topUsage(stats.items), ability: topUsage(stats.abilities) };
        },
        retry: false,
      })),
      combine: (results) => byName(names, results),
    },
    queryClient,
  );
}
