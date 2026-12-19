import { isChampions } from '../utils/teamRules';
import { useChampionsRoster } from './useChampionsRoster';

/**
 * Ids das entradas da `pool` legais no formato do time, ou null quando o time é da Smogon (tudo vale). No Champions,
 * um Set vazio sem formato escolhido, enquanto o roster carrega ou se ele falhar: nada entra sem o roster.
 */
export function useChampionsLegality(rules, pool) {
  const champions = isChampions(rules);
  const { ids } = useChampionsRoster(champions ? rules.formatId : null, pool);
  return champions ? ids : null;
}
