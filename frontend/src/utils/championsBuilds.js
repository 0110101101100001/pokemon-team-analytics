import { createTextMatcher } from './textMatch';

// Builds dos times de torneio do Limitless (champions_builds), na aba Uso do Champions. `types` e `form` vêm no nome
// do Showdown ("Fire", "Charizard-Mega-Y"); `species` é o Pokémon antes de megaevoluir.

/** Diferença de win rate abaixo disso (em pontos percentuais) fica cinza: ruído, não vantagem. */
export const DELTA_NOISE = 0.5;

/** Busca (Pokémon, golpe ou item), tier, tipo e só Megas. */
export function filterBuilds(builds, { term = '', tier = '', type = '', megasOnly = false } = {}) {
  const matches = createTextMatcher(term);
  return builds.filter((build) => matches(build.form, build.species, build.item, ...build.moves)
    && (!tier || build.tier_letter === tier)
    && (!type || build.types.some((kind) => kind.toLowerCase() === type))
    && (!megasOnly || build.mega));
}

const SORTS = {
  teams: (a, b) => b.teams - a.teams || a.form.localeCompare(b.form),
  win_rate: (a, b) => (b.win_rate ?? -1) - (a.win_rate ?? -1) || b.teams - a.teams,
  coverage: (a, b) => b.super_effective.length - a.super_effective.length
    || a.resisted.length - b.resisted.length || b.teams - a.teams,
};
export const BUILD_SORTS = Object.keys(SORTS);

export const sortBuilds = (builds, key) => [...builds].sort(SORTS[key] ?? SORTS.teams);

/** 'good' acima da média da forma, 'bad' abaixo, 'flat' quando a diferença é menor que meio ponto. */
export function deltaTone(delta) {
  if (delta == null || Math.abs(delta) < DELTA_NOISE) return 'flat';
  return delta > 0 ? 'good' : 'bad';
}

/** A espécie aparece na visão Por Pokémon quando o nome bate ou alguma build dela tem o golpe ou o item buscado. */
export function speciesMatching(builds, term) {
  const matches = createTextMatcher(term);
  return new Set(builds.filter((build) => matches(build.item, ...build.moves)).map((build) => build.species));
}
