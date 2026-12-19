import { buildSmogonBadgeMap } from './smogon';
import { MAX_IV, STAT_KEYS } from './stats';

// Regras de um time: Smogon (o padrão, e o de todo time antigo) ou um formato do Pokémon Champions. Escolhidas ao
// começar o time e fixas depois; salvas em teams.ruleset e teams.format_id.
export const SMOGON_RULES = { ruleset: 'smogon', formatId: null };
export const championsRules = (formatId) => ({ ruleset: 'champions', formatId });
export const isChampions = (rules) => rules?.ruleset === 'champions';

/** Regras de um time salvo (linha de teams); linhas sem a coluna são Smogon. */
export const rulesOfSaved = (saved) =>
  saved?.ruleset === 'champions' && saved.format_id ? championsRules(saved.format_id) : SMOGON_RULES;

// Pontos de atributo do Champions: 0 a 32 por atributo e 66 no total, sempre no nível 50 com IV 31. No Showdown
// (mod champions), o primeiro ponto vale 4 EVs e os outros 8 cada: stat = base + pontos + 20 (HP: base + pontos + 75).
export const CHAMPIONS_LEVEL = 50;
export const MAX_POINTS = 32;
export const MAX_POINTS_TOTAL = 66;

export const EMPTY_POINTS = Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
const PERFECT_IVS = Object.fromEntries(STAT_KEYS.map((key) => [key, MAX_IV]));

export const pointsTotal = (points) => STAT_KEYS.reduce((sum, key) => sum + (points?.[key] ?? 0), 0);

/** Os EVs equivalentes aos pontos, para o cálculo de atributos e de dano que já trabalha com EVs. */
export const pointsToEvs = (points) =>
  Object.fromEntries(STAT_KEYS.map((key) => [key, points[key] > 0 ? points[key] * 8 - 4 : 0]));

/** Pontos de um atributo limitados a 0–32 e ao que ainda cabe nos 66. */
export function clampPoints(points, key, value) {
  const wanted = Math.min(MAX_POINTS, Math.max(0, Math.round(Number(value) || 0)));
  return Math.min(wanted, MAX_POINTS_TOTAL - (pointsTotal(points) - (points[key] ?? 0)));
}

/**
 * Pontos de um set qualquer: os guardados; ou EVs que já cabem em pontos (vindos do Showdown do Champions, que usa o
 * campo de EVs para os pontos); ou EVs comuns convertidos, cortados no total de 66.
 */
export function pointsFromSet(set) {
  if (set.statPoints) return { ...EMPTY_POINTS, ...set.statPoints };
  const evs = set.evs ?? EMPTY_POINTS;
  const alreadyPoints = STAT_KEYS.every((key) => (evs[key] ?? 0) <= MAX_POINTS) && pointsTotal(evs) <= MAX_POINTS_TOTAL;
  const points = { ...EMPTY_POINTS };
  for (const key of STAT_KEYS) {
    const value = alreadyPoints ? evs[key] ?? 0 : Math.ceil((evs[key] ?? 0) / 8);
    points[key] = clampPoints(points, key, value);
  }
  return points;
}

/** O set nas regras do Champions: pontos (e os EVs equivalentes), nível 50, IV 31 e sem Tera. */
export function toChampionsSet(set, points = pointsFromSet(set)) {
  return { ...set, statPoints: points, evs: pointsToEvs(points), ivs: PERFECT_IVS, level: CHAMPIONS_LEVEL, teraType: null };
}

/** Membro como o Showdown do Champions espera no texto do time: os pontos no campo de EVs. */
export const showdownMember = (member) =>
  member.set?.statPoints ? { ...member, set: { ...member.set, evs: member.set.statPoints } } : member;

/** Ids das entradas da grade que estão no roster (nomes do Showdown), pelos mesmos nomes da Smogon. */
export function legalIdsOf(pool, roster) {
  const legal = buildSmogonBadgeMap(pool, roster.map((row) => row.pokemon));
  return new Set(pool.filter((entry) => legal[entry.name]).map((entry) => entry.id));
}
