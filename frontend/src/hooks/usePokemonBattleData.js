import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBattleForms, fetchPokemonDetail } from '../services/api';
import { queryClient } from '../services/queryClient';
import { toBaseStats } from '../utils/stats';

const EMPTY = { status: 'idle', id: null, types: [], baseStats: null, weight: null, learnset: [], abilities: [], hiddenAbility: null };
const LOADING = { ...EMPTY, status: 'loading' };
const ERROR = { ...EMPTY, status: 'error' };

const battleDataFrom = (data) => ({
  status: 'ready',
  id: data.id,
  types: data.types.map(({ type }) => type.name),
  baseStats: toBaseStats(data.stats),
  // A PokéAPI dá o peso em hectogramas.
  weight: data.weight ? data.weight / 10 : null,
  learnset: data.moves.map(({ move }) => move.name).sort(),
  // Habilidades da espécie na ordem do jogo; a oculta vem por último.
  abilities: data.abilities.map(({ ability }) => ability.name),
  hiddenAbility: data.abilities.find((entry) => entry.is_hidden)?.ability.name ?? null,
});

/** Os dados do hook fora da renderização, para quem está na reserva; a forma, quando há, vale no lugar da base. */
export const fetchCombatData = (name, form) => fetchPokemonDetail(form || name).then(battleDataFrom);

/**
 * Atributos base, tipos, golpes que aprende e habilidades de um Pokémon, para o editor de sets e a calculadora.
 * `name` nulo desliga o hook. As respostas ficam no cache do serviço: voltar a um Pokémon não refaz a requisição.
 */
export function usePokemonBattleData(name) {
  const { data, status } = useQuery(
    { queryKey: ['pokemon-detail', name], queryFn: () => fetchPokemonDetail(name), enabled: Boolean(name), select: battleDataFrom },
    queryClient,
  );
  if (!name) return EMPTY;
  if (status === 'success') return data;
  return status === 'error' ? ERROR : LOADING;
}

const NO_FORMS = [];

/** Megas e Primal disponíveis para uma variedade (lista vazia enquanto carrega ou se não houver). */
export function useBattleForms(name) {
  const { data } = useQuery(
    { queryKey: ['battle-forms', name], queryFn: () => fetchBattleForms(name), enabled: Boolean(name) },
    queryClient,
  );
  return (name && data) || NO_FORMS;
}

/**
 * Dados de batalha de um Pokémon com a forma escolhida (Mega/Primal) por cima da base:
 * atributos, tipos e habilidades vêm da forma; os golpes, da base (a PokéAPI não lista golpes das Megas).
 */
export function useFormBattleData(baseName, formName) {
  const base = usePokemonBattleData(baseName);
  const form = usePokemonBattleData(formName || null);
  // Memorizado: quem usa o resultado como dependência só recalcula quando os dados mudam.
  return useMemo(() => {
    if (!formName) return base;
    const status = form.status === 'ready' && base.status !== 'ready' ? base.status : form.status;
    return { ...form, learnset: base.learnset, status };
  }, [formName, base, form]);
}
