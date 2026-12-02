import MEGA_LIST from '../data/megas.json';
import { createTextMatcher } from './textMatch';

// Megas e Primais de megas.json (scripts/build-megas.mjs), com a diferença de cada atributo para a forma base.

export const MEGA_STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

const sum = (values) => values.reduce((total, value) => total + value, 0);

export const MEGAS = MEGA_LIST.map((mega) => ({
  ...mega,
  isPrimal: mega.name.endsWith('-primal'),
  diffs: mega.stats.map((value, index) => value - (mega.baseStats[index] ?? 0)),
  total: sum(mega.stats),
  baseTotal: sum(mega.baseStats),
  typesChanged: mega.types.join('/') !== mega.baseTypes.join('/'),
}));

const GENERATION_BY_FORM = new Map(MEGAS.map((mega) => [mega.name, mega.generation]));

/** Geração de estreia de uma Mega ou Primal ("raichu-mega-x" → 9), ou null para outras formas. */
export const megaGeneration = (formName) => GENERATION_BY_FORM.get(formName) ?? null;

// As Megas da 9ª geração são de Legends: Z-A, que se passa em Kalos: o nome da região da geração enganaria.
const MEGA_DEBUT_LABELS = { 6: '6ª geração · X / Y e ORAS', 9: '9ª geração · Legends: Z-A' };

/** Rótulo da estreia de uma Mega pela geração, ou null se não houver um próprio. */
export const megaDebutLabel = (generation) => MEGA_DEBUT_LABELS[generation] ?? null;

/** Filtra por texto (nome da Mega, da forma base ou da pedra; busca de utils/textMatch.js) e pelos tipos da Mega (todos). */
export function filterMegas(megas, { term, types = [] }) {
  const matches = createTextMatcher(term);
  return megas.filter((mega) => types.every((type) => mega.types.includes(type)) && matches(mega.name, mega.base, mega.stone));
}

// Filtros da Pokédex que descrevem a própria Mega (tipo e geração dela; raridade e grupo de ovos são da espécie).
// Habilidade também é da Mega, mas vem de megas.json. Os demais (golpe, builds e estatísticas da Smogon,
// Gigantamax, diferença de gênero) valem pela forma base, que é quem aprende golpes e joga na Smogon.
const MEGA_OWN_FILTERS = new Set(['type', 'generation', 'region', 'rarity', 'eggGroup']);

/** Separa os filtros ativos da Pokédex em os da Mega (`own`), as habilidades e os da forma base (`base`). */
export function splitMegaFilters(activeFilters) {
  const own = [];
  const abilities = [];
  const base = [];
  for (const filter of activeFilters) {
    if (filter.type === 'ability') abilities.push(filter.value);
    else if (MEGA_OWN_FILTERS.has(filter.type)) own.push(filter);
    else base.push(filter);
  }
  return { own, abilities, base };
}

/** A Mega como entrada da Pokédex, para os filtros: a da forma base com o nome, os tipos e a geração da Mega. */
export const megaAsEntry = (mega, baseEntry) => ({
  ...baseEntry,
  name: mega.name,
  id: mega.id,
  isForm: true,
  types: mega.types,
  generation: mega.generation,
  region: null,
});
