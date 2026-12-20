import { DEFAULT_ARCHETYPE, STRUCTURE_KEYS, archetypeByKey, archetypeFit, checklistOf } from './archetypes';
import { createObjective, teamObjective } from './sketchObjective';
import { MAX_SHARED, searchTeams } from './sketchSearch';
import { coveredRoles } from './teamRoles';
import { TEAM_SIZE, buildTeamProfile, rankCandidates, speciesOf } from './teamScore';

export { MAX_SHARED };

/*
  Esboço: times completos para um rascunho em um estilo. A busca (sketchSearch) maximiza o mesmo objetivo que o
  card mostra e que ordena as trocas (teste do meta + estilo, ver sketchObjective); aqui ficam as regras do plano
  (tier, "Não usar", tipos repetidos, setters de outro clima) e o que o card mostra de cada time.
*/

const roundScore = (value) => Math.round(value * 10) / 10;

/** Entradas com nome na Smogon e uso mínimo no tier: sem isso entram banidos e Pokémon de outros tiers. */
export function tierPoolOf(pool, meta, minUsage = 1, banned = new Set()) {
  return pool.filter((entry) => {
    if (banned.has(entry.name)) return false;
    const smogonName = meta.names.get(entry.name);
    return smogonName != null && (meta.stats.get(smogonName)?.usage ?? 0) >= minUsage;
  });
}

/** Se o candidato cabe na regra de tipos repetidos (`maxPerType` null desliga a regra). */
export const fitsTypeRule = (team, candidate, maxPerType) => maxPerType == null
  || candidate.types.every((type) => team.filter((member) => member.types.includes(type)).length < maxPerType);

/** Se o estilo tira o candidato da busca (setter de outro clima em um time de clima). */
export const excludedByStyle = (candidate, archetype, meta) =>
  (archetype.excludes ?? []).some((role) => meta.roles?.get(candidate.name)?.has(role));

/** Pokémon escolhidos (fora do rascunho) que contam para a diversidade: em um estilo de clima, sem o setter. */
export function diversitySpecies(picks, archetype, meta) {
  const setter = archetype.weather && `weather:${archetype.weather}`;
  return picks
    .map((pick) => pick.pokemon ?? pick)
    .filter((pokemon) => !(setter && meta.roles?.get(pokemon.name)?.has(setter)))
    .map(speciesOf);
}

// Estrutura que melhor descreve o time ("Bulky Offense" em um time de sol), para o título do card.
function structureOf(team, archetype, meta) {
  if (STRUCTURE_KEYS.includes(archetype.key)) return null;
  const [best] = STRUCTURE_KEYS
    .map((key) => ({ label: archetypeByKey(key).label, score: archetypeFit(team, archetypeByKey(key), meta).score }))
    .sort((a, b) => b.score - a.score);
  return best.label;
}

/** O que o card mostra de um time: título com o plano, brechas de tipo e quem cobre cada função do estilo. */
export function describeTeam(team, archetype, meta) {
  const covered = coveredRoles(team, meta);
  const coveredBy = Object.fromEntries(checklistOf(archetype).map((role) => [
    role,
    team.filter((member) => meta.roles?.get(member.name)?.has(role)).map((member) => member.name),
  ]));
  return {
    title: [archetype.label, structureOf(team, archetype, meta)].filter(Boolean).join(' · '),
    holes: buildTeamProfile(team).threats,
    roles: { covered: checklistOf(archetype).filter((role) => covered.has(role)), all: [...covered], coveredBy },
  };
}

// Nota e motivos de cada Pokémon adicionado em relação ao resto do time pronto, no formato do ranking de sugestões.
function rankedPick(pokemon, team, meta) {
  const [ranked] = rankCandidates(team.filter((member) => member !== pokemon), [pokemon], { limit: 1, meta });
  return { pokemon, fromSeed: false, score: ranked?.score ?? 0, reasons: ranked?.reasons ?? {} };
}

function toVariation(seed, { team, added, fit, rating }, archetype, meta) {
  const picks = added.map((pokemon) => rankedPick(pokemon, team, meta));
  return {
    ...describeTeam(team, archetype, meta),
    members: [...seed.map((pokemon) => ({ pokemon, fromSeed: true })), ...picks],
    total: roundScore(picks.reduce((sum, pick) => sum + pick.score, 0)),
    fit,
    gauntlet: rating,
  };
}

/**
 * Times completos para o rascunho (0 a 5 Pokémon; vazio = começar do zero) em um estilo, com o meta do tier
 * (ver attachRoles). Opções:
 * - `archetype`, `banned` (nomes de entrada), `maxPerType` (ex.: 2), `variants`, `minUsage`;
 * - `objective`: o que a busca maximiza (createObjective; o de sketchContext inclui o teste do meta). Sem ele, só o estilo;
 * - `rate(team)` → { score 0–100, … }: o teste do meta completo de cada time entregue, com as ameaças que o card lista;
 * - `avoid`: listas de espécies (outros cards) com que cada time divide no máximo MAX_SHARED Pokémon;
 * - `exclude`: composições que não podem sair (espécies do time inteiro, ordenadas e unidas por "|").
 * Devolve [{ title, members, holes, total, fit, roles, gauntlet }] do maior objetivo para o menor; [] com o rascunho
 * cheio, sem meta ou quando nenhum time cumpre as funções obrigatórias.
 */
export function sketchTeams(seed, pool, meta, {
  archetype = DEFAULT_ARCHETYPE,
  banned = [],
  maxPerType = null,
  variants = 3,
  minUsage = 1,
  objective = null,
  rate = null,
  avoid = [],
  exclude = [],
} = {}) {
  if (!meta || seed.length >= TEAM_SIZE) return [];

  const scorer = objective ?? createObjective({ archetype, meta });
  const seedSpecies = new Set(seed.map(speciesOf));
  const candidates = tierPoolOf(pool, meta, minUsage, new Set(banned))
    .filter((entry) => !seedSpecies.has(speciesOf(entry)) && !excludedByStyle(entry, archetype, meta));
  const found = searchTeams({
    seed: seed.map((pokemon) => scorer.profileOf(pokemon)),
    candidates: candidates.map((pokemon) => scorer.profileOf(pokemon)),
    objective: scorer,
    variants,
    maxPerType,
    avoid,
    exclude,
  });

  // O teste do meta completo refaz a nota de cada time entregue; a ordem final é a do objetivo.
  return found
    .map(({ picks, score }) => {
      const added = picks.map((pick) => pick.pokemon);
      const team = [...seed, ...added];
      const fit = archetypeFit(team, archetype, meta);
      const rating = rate ? rate(team) : null;
      return { team, added, fit, rating, relevance: rating ? teamObjective(rating, fit) : score };
    })
    .sort((a, b) => b.relevance - a.relevance)
    .map((choice) => toVariation(seed, choice, archetype, meta));
}
