import { STAT_KEYS, formatStatLine } from '../i18n/labels';
import { natureMultiplier, natureOf } from './stats';
import { CHAMPIONS_LEVEL } from './teamRules';

// Contas do Pokémon Champions: nível 50, IV 31 e pontos de atributo (0 a 32 por atributo, 66 no total) no lugar dos
// EVs. Os spreads do chaos do Smogon para os formatos do Champions já vêm em pontos ("Adamant:32/32/0/0/2/0").

const SPREAD = /^([A-Za-z]+):(\d+(?:\/\d+){5})$/;
const PLACEHOLDER = /^(other|nothing)$/i;

/** "Adamant:32/32/0/0/2/0" → { nature: 'Adamant', points: { hp: 32, … } }; null para "Other" e afins. */
export function parseSpread(key) {
  const match = SPREAD.exec(key);
  if (!match) return null;
  const values = match[2].split('/').map(Number);
  return { nature: match[1], points: Object.fromEntries(STAT_KEYS.map((stat, index) => [stat, values[index]])) };
}

/** "32 HP / 32 Atq / 2 Vel": só os atributos com pontos. */
export function formatPoints(points) {
  const line = formatStatLine(Object.fromEntries(STAT_KEYS.filter((key) => points?.[key] > 0).map((key) => [key, points[key]])));
  return line || 'Sem pontos';
}

/**
 * Velocidade no nível 50 com IV 31. Com os pontos convertidos em EVs (8 × pontos − 4), a fórmula dos jogos fica
 * base + pontos + 20 antes da natureza.
 */
export const speedStat = (base, points = 0, multiplier = 1) => Math.floor((base + points + 20) * multiplier);

/** Colunas da tabela de velocidade: neutra e positiva com 32 pontos, Scarf e Tailwind sobre a positiva, e Trick Room
 * sem pontos e com natureza negativa. */
export function speedTiers(base) {
  const positive = speedStat(base, 32, 1.1);
  return {
    neutral: speedStat(base, 32),
    positive,
    scarf: Math.floor(positive * 1.5),
    tailwind: positive * 2,
    trickRoom: speedStat(base, 0, 0.9),
  };
}

/** Velocidades que os spreads do meta dão ao Pokémon: [{ speed, percent }], da mais comum à menos comum. */
export function metaSpeeds(base, spreads) {
  const totals = new Map();
  for (const [key, percent] of Object.entries(spreads ?? {})) {
    const spread = parseSpread(key);
    if (!spread) continue;
    const speed = speedStat(base, spread.points.spe, natureMultiplier(natureOf(spread.nature.toLowerCase()), 'spe'));
    totals.set(speed, (totals.get(speed) ?? 0) + percent);
  }
  return [...totals].map(([speed, percent]) => ({ speed, percent })).sort((a, b) => b.percent - a.percent);
}

/** As `count` entradas mais usadas de um registro do chaos, sem "Other" e "Nothing": [{ name, percent }]. */
export const topShares = (record, count) =>
  Object.entries(record ?? {})
    .filter(([name]) => !PLACEHOLDER.test(name))
    .sort(([, a], [, b]) => b - a)
    .slice(0, count)
    .map(([name, percent]) => ({ name, percent }));

/** Naturezas somadas a partir dos spreads (o chaos não tem campo próprio para elas). */
export function natureShares(spreads, count) {
  const totals = {};
  for (const [key, percent] of Object.entries(spreads ?? {})) {
    const spread = parseSpread(key);
    if (spread) totals[spread.nature] = (totals[spread.nature] ?? 0) + percent;
  }
  return topShares(totals, count);
}

/** Spreads mais usados, já decompostos: [{ key, nature, points, percent }]. */
export const spreadShares = (spreads, count) =>
  topShares(spreads, Infinity)
    .map(({ name, percent }) => ({ key: name, percent, ...parseSpread(name) }))
    .filter((spread) => spread.points)
    .slice(0, count);

/**
 * Texto de importação do Showdown para uma build do Pikalytics. A build não tem pontos nem natureza (o Pikalytics
 * não publica os das listas de times), então vão só item, habilidade, nível e golpes, como no export do próprio site.
 */
export function showdownBuildText(pokemon, build) {
  const lines = [build.item ? `${pokemon} @ ${build.item}` : pokemon];
  if (build.ability) lines.push(`Ability: ${build.ability}`);
  lines.push(`Level: ${CHAMPIONS_LEVEL}`);
  for (const move of build.moves) lines.push(`- ${move}`);
  return lines.join('\n');
}
