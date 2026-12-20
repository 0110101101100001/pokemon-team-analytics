import { TEAM_SIZE } from './teamScore';

/*
  Busca do esboço sobre perfis de Pokémon (ver createObjective), sempre pelo próprio objetivo do card:
  1. feixe: os times parciais crescem um Pokémon por vez; ficam os BEAM_WIDTH melhores, com um desconto pequeno
     por Pokémon em comum para o feixe não virar variações de um time só;
  2. subida de encosta: os FINALISTS melhores times completos trocam um membro por vez enquanto alguma troca sobe
     o objetivo, então nenhuma troca de um Pokémon melhora o time entregue (a mesma conta do painel de troca);
  3. variações em sequência: cada uma é a melhor que divide no máximo MAX_SHARED Pokémon com as anteriores (e com
     os outros cards, ao regenerar), descontando OVERLAP_PENALTY pontos do objetivo por Pokémon em comum.
  Em um estilo de clima o setter não conta como Pokémon em comum: repetir o único setter bom do tier é aceitável.

  Medido no meta real de novembro/2026 (OU, UU e Ubers, todos os estilos): feixe de 32 com 16 finalistas, quase
  3× mais lento, muda a média do objetivo do primeiro time em menos de 0,1 ponto.
*/

/** Pokémon em comum (fora do rascunho e do setter de clima) que duas variações podem dividir: limite rígido. */
export const MAX_SHARED = 2;
const BEAM_WIDTH = 12;
const FINALISTS = 6;
const BEAM_OVERLAP_PENALTY = 3;
const OVERLAP_PENALTY = 6;
const MAX_CLIMB_ROUNDS = 12;
// Trocas que sobem menos do que isso são ruído de arredondamento, não melhora.
const MIN_GAIN = 1e-9;

const compositionKey = (team) => team.map((profile) => profile.species).sort().join('|');

function typeCounts(team) {
  const counts = new Map();
  for (const profile of team) for (const type of profile.types) counts.set(type, (counts.get(type) ?? 0) + 1);
  return counts;
}

const fitsTypes = (counts, candidate, maxPerType) =>
  counts == null || candidate.types.every((type) => (counts.get(type) ?? 0) < maxPerType);

/*
  Contexto de uma busca: o rascunho fixo, os candidatos e as regras. `rivals` são os conjuntos de espécies das
  variações já escolhidas e dos outros cards; `shared[i]` conta os Pokémon em comum com o rival i.
*/
function createSearch({ seed, candidates, objective, maxPerType, exclude }) {
  const slots = TEAM_SIZE - seed.length;
  const indexOf = new Map(candidates.map((candidate, index) => [candidate, index]));
  const team = [...seed];
  const pickKey = (picks) => picks.map((pick) => indexOf.get(pick)).sort((a, b) => a - b).join(',');

  // Contagens com o rival depois de somar o candidato; null passa do limite rígido.
  function sharedWith(base, candidate, rivals) {
    if (candidate.setter || rivals.length === 0) return base;
    const shared = base.map((count, index) => count + (rivals[index].has(candidate.species) ? 1 : 0));
    return shared.some((count) => count > MAX_SHARED) ? null : shared;
  }

  const sharedOf = (picks, rivals) => rivals.map((rival) => picks.filter((pick) => !pick.setter && rival.has(pick.species)).length);
  const penaltyOf = (shared) => OVERLAP_PENALTY * Math.max(0, ...shared);

  // Avalia `team` (rascunho + escolhas no buffer) com o candidato no fim. null se faltar função obrigatória demais
  // para as vagas que sobram ou se o time completo for uma composição excluída.
  function valueWith(candidate, slotsAfter) {
    team.push(candidate);
    const feasible = objective.missingRequired(team) <= slotsAfter
      && !(slotsAfter === 0 && exclude.size && exclude.has(compositionKey(team)));
    const value = feasible ? objective.score(team) : null;
    team.pop();
    return value;
  }

  function fillTeam(picks) {
    team.length = seed.length;
    for (const pick of picks) team.push(pick);
    return {
      taken: new Set(team.map((profile) => profile.species)),
      counts: maxPerType == null ? null : typeCounts(team),
    };
  }

  function expand(beam, depth, rivals) {
    const slotsAfter = slots - depth - 1;
    const children = new Map();
    for (const state of beam) {
      const { taken, counts } = fillTeam(state.picks);
      for (const candidate of candidates) {
        if (taken.has(candidate.species) || !fitsTypes(counts, candidate, maxPerType)) continue;
        const shared = sharedWith(state.shared, candidate, rivals);
        if (!shared) continue;
        const picks = [...state.picks, candidate];
        const key = pickKey(picks);
        if (children.has(key)) continue;
        const score = valueWith(candidate, slotsAfter);
        if (score == null) continue;
        children.set(key, { picks, shared, score, value: score - penaltyOf(shared) });
      }
    }
    return [...children.values()];
  }

  // Os melhores estados, descontando a sobreposição com os já escolhidos para o feixe não virar um time só.
  function selectBeam(states, width) {
    const remaining = states.sort((a, b) => b.value - a.value).slice(0, width * 4);
    const chosen = [];
    const chosenPicks = [];
    while (chosen.length < width && remaining.length) {
      let bestIndex = 0;
      let bestValue = -Infinity;
      remaining.forEach((state, index) => {
        let overlap = 0;
        for (const picks of chosenPicks) {
          let common = 0;
          for (const pick of state.picks) if (picks.has(pick)) common += 1;
          overlap = Math.max(overlap, common);
        }
        const value = state.value - BEAM_OVERLAP_PENALTY * overlap;
        if (value > bestValue) {
          bestValue = value;
          bestIndex = index;
        }
      });
      const [state] = remaining.splice(bestIndex, 1);
      chosen.push(state);
      chosenPicks.push(new Set(state.picks));
    }
    return chosen;
  }

  // Melhor troca de um membro, ou null se nenhuma sobe o valor.
  function bestSwap(state, rivals) {
    let best = null;
    state.picks.forEach((current, slot) => {
      const rest = state.picks.filter((_, index) => index !== slot);
      const { taken, counts } = fillTeam(rest);
      const restShared = sharedOf(rest, rivals);
      for (const candidate of candidates) {
        if (candidate.species === current.species || taken.has(candidate.species) || !fitsTypes(counts, candidate, maxPerType)) continue;
        const shared = sharedWith(restShared, candidate, rivals);
        if (!shared) continue;
        const score = valueWith(candidate, 0);
        if (score == null) continue;
        const value = score - penaltyOf(shared);
        if (value > (best?.value ?? state.value) + MIN_GAIN) best = { slot, candidate, shared, score, value };
      }
    });
    return best;
  }

  function climb(start, rivals) {
    let state = start;
    for (let round = 0; round < MAX_CLIMB_ROUNDS; round += 1) {
      const swap = bestSwap(state, rivals);
      if (!swap) break;
      const picks = state.picks.map((pick, index) => (index === swap.slot ? swap.candidate : pick));
      state = { picks, shared: swap.shared, score: swap.score, value: swap.value };
    }
    return state;
  }

  /** O melhor time completo que respeita os rivais, ou null. */
  return function bestTeam(rivals) {
    let beam = [{ picks: [], shared: rivals.map(() => 0), score: 0, value: 0 }];
    for (let depth = 0; depth < slots; depth += 1) {
      const children = expand(beam, depth, rivals);
      if (children.length === 0) return null;
      beam = selectBeam(children, depth === slots - 1 ? FINALISTS : BEAM_WIDTH);
    }
    return beam
      .map((state) => climb(state, rivals))
      .reduce((best, state) => (state.value > best.value ? state : best));
  };
}

/**
 * Até `variants` times para o rascunho, cada um { picks, score } (perfis escolhidos, fora do rascunho, e o objetivo).
 * `seed` e `candidates` são perfis de createObjective; os candidatos já vêm sem as espécies do rascunho e dentro
 * das regras do plano. `avoid` são listas de espécies (outros cards) tratadas como variações já escolhidas;
 * `exclude`, composições (espécies do time inteiro, ordenadas e unidas por "|") que não podem sair.
 */
export function searchTeams({ seed, candidates, objective, variants = 3, maxPerType = null, avoid = [], exclude = [] }) {
  if (seed.length >= TEAM_SIZE || candidates.length === 0) return [];
  const bestTeam = createSearch({ seed, candidates, objective, maxPerType, exclude: new Set(exclude) });
  const rivals = avoid.map((species) => new Set(species));
  const found = [];
  while (found.length < variants) {
    const best = bestTeam(rivals);
    if (!best) break;
    found.push({ picks: best.picks, score: best.score });
    rivals.push(new Set(best.picks.filter((pick) => !pick.setter).map((pick) => pick.species)));
  }
  return found;
}
