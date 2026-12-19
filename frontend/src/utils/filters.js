import { typeLabel } from '../i18n/labels';
export const formatSlug = (slug) =>
  slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

export const filterKey = (filter) => `${filter.type}:${filter.value}`;

const DEX_QUERY = /^(?:#|n[º°o]\.?\s*)?(\d+)$/i;

/**
 * Converte o texto da pesquisa em um predicado sobre as entradas da grade.
 * - Nome: "char", "mr mime" (espaços equivalem a hífens no slug).
 * - Número: "25", "#25", "Nº 25". Sem zeros à esquerda é prefixo (25 → 25, 250–259);
 *   com zeros à esquerda ("025") é o número exato. As formas compartilham o número da espécie.
 */
export function createSearchMatcher(rawTerm) {
  const term = rawTerm.trim().toLowerCase();
  if (!term) return null;

  const dex = term.match(DEX_QUERY);
  if (dex) {
    const digits = dex[1];
    if (digits.startsWith('0')) {
      const exact = Number(digits);
      return (p) => p.number === exact;
    }
    return (p) => String(p.number).startsWith(digits);
  }

  const slug = term.replace(/\s+/g, '-');
  return (p) => p.name.includes(slug);
}

/**
 * Predicado dos filtros ativos, sem a busca. Gerações, regiões e raridades: OR dentro do grupo; os demais: AND.
 * Filtros remotos ainda carregando (ou que falharam) são ignorados até terem o Set de ids. Null sem filtros.
 * Região: com as formas na grade (`formsShown`), só as formas regionais; sem elas, as espécies que têm essas formas.
 */
export function createFiltersMatcher(activeFilters, remoteFilterSets = {}, { formsShown = true } = {}) {
  if (activeFilters.length === 0) return null;
  const gens = new Set();
  const regions = new Set();
  const rarities = new Set();
  const types = [];
  const eggGroups = [];
  const idSets = [];
  const flags = [];
  for (const f of activeFilters) {
    if (f.type === 'generation') gens.add(Number(f.value));
    else if (f.type === 'region') regions.add(f.value);
    else if (f.type === 'rarity') rarities.add(f.value);
    else if (f.type === 'type') types.push(f.value);
    else if (f.type === 'eggGroup') eggGroups.push(f.value);
    else if (f.type === 'gmax') flags.push(['hasGmax', f.value === 'with']);
    else if (f.type === 'gender') flags.push(['hasGenderDiff', true]);
    else if (f.type === 'fossil') flags.push(['isFossil', true]);
    else if (remoteFilterSets[filterKey(f)] instanceof Set) idSets.push(remoteFilterSets[filterKey(f)]);
  }
  const regionMatches = (region) => regions.has('any') || regions.has(region);
  return (p) =>
    (!gens.size || gens.has(p.generation)) &&
    (!regions.size || (formsShown
      ? p.region !== null && regionMatches(p.region)
      : (p.regionalForms ?? []).some(regionMatches))) &&
    (!rarities.size || rarities.has(p.rarity ?? 'common')) &&
    types.every((t) => p.types.includes(t)) &&
    eggGroups.every((g) => p.eggGroups.includes(g)) &&
    flags.every(([flag, expected]) => p[flag] === expected) &&
    idSets.every((ids) => ids.has(p.id));
}

/**
 * Filtros e busca sobre a lista da grade. Com busca, os resultados vêm por relevância (ver `createSearch`)
 * e, dentro da mesma relevância, na ordem da lista.
 */
export function filterPokedex(list, { search = null, matchesFilters = null }) {
  if (!search && !matchesFilters) return list;
  if (!search) return list.filter(matchesFilters);

  const ranked = [];
  for (const entry of list) {
    const rank = search(entry);
    if (rank !== undefined && (!matchesFilters || matchesFilters(entry))) ranked.push({ entry, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map(({ entry }) => entry);
}

export const GENERATIONS = [
  { value: '1', label: '1ª geração · Kanto' },
  { value: '2', label: '2ª geração · Johto' },
  { value: '3', label: '3ª geração · Hoenn' },
  { value: '4', label: '4ª geração · Sinnoh' },
  { value: '5', label: '5ª geração · Unova' },
  { value: '6', label: '6ª geração · Kalos' },
  { value: '7', label: '7ª geração · Alola' },
  { value: '8', label: '8ª geração · Galar' },
  { value: '9', label: '9ª geração · Paldea' },
];

// Nomes oficiais em inglês (os slugs da PokéAPI vêm das versões japonesas: ground = Field, plant = Grass…).
const EGG_GROUP_LABELS = {
  monster: 'Monster',
  water1: 'Water 1',
  water2: 'Water 2',
  water3: 'Water 3',
  bug: 'Bug',
  flying: 'Flying',
  ground: 'Field',
  fairy: 'Fairy',
  plant: 'Grass',
  humanshape: 'Human-Like',
  mineral: 'Mineral',
  indeterminate: 'Amorphous',
  ditto: 'Ditto',
  dragon: 'Dragon',
  'no-eggs': 'Undiscovered',
};

export const eggGroupLabel = (name) => EGG_GROUP_LABELS[name] ?? formatSlug(name);

const LABEL_PREFIX = {
  type: 'Tipo',
  ability: 'Habilidade',
  move: 'Golpe',
  eggGroup: 'Ovos',
};

/** Filtros de valores fixos: { tipo: [{ value, label, option }] }. `option` é o texto no select. */
export const FIXED_FILTERS = {
  gmax: [
    { value: 'with', label: 'Com Gigantamax', option: 'Com Gigantamax' },
    { value: 'without', label: 'Sem Gigantamax', option: 'Sem Gigantamax' },
  ],
  // `speciesLabel`: a etiqueta com as formas escondidas, quando o filtro mostra as espécies que têm a forma.
  region: [
    { value: 'any', label: 'Formas regionais', speciesLabel: 'Com forma regional', option: 'Todas as regionais' },
    { value: 'alola', label: 'Forma de Alola', speciesLabel: 'Com forma de Alola', option: 'Alola' },
    { value: 'galar', label: 'Forma de Galar', speciesLabel: 'Com forma de Galar', option: 'Galar' },
    { value: 'hisui', label: 'Forma de Hisui', speciesLabel: 'Com forma de Hisui', option: 'Hisui' },
    { value: 'paldea', label: 'Forma de Paldea', speciesLabel: 'Com forma de Paldea', option: 'Paldea' },
  ],
  rarity: [
    { value: 'legendary', label: 'Lendários', option: 'Lendários' },
    { value: 'mythical', label: 'Míticos', option: 'Míticos' },
    { value: 'common', label: 'Comuns', option: 'Comuns (nem lendário nem mítico)' },
  ],
  builds: [{ value: 'with', label: 'Com build da Smogon', option: 'Com build da Smogon' }],
  gender: [{ value: 'with', label: 'Diferença de gênero', option: 'Diferença de gênero' }],
  fossil: [{ value: 'with', label: 'Fósseis', option: 'Fósseis' }],
  // Estatísticas de uso na Smogon (o indicador saiu dos cards): Todos é não ter o filtro.
  smogon: [
    { value: 'with', label: 'Com estatísticas Smogon', option: 'Com' },
    { value: 'without', label: 'Sem estatísticas Smogon', option: 'Sem' },
  ],
};

// Filtro "Local" da Pokédex regional: valor "<jogo>|<local>", resolvido pelos dados do jogo (usePokedexFilters).
export const LOCATION_FILTER = 'location';

/** O filtro de um local do jogo (`location` de services/gameLocations), com o nome em inglês na pílula. */
export const locationFilter = (gameId, location) => ({
  type: LOCATION_FILTER,
  value: `${gameId}|${location.slug}`,
  label: `Local: ${location.name}`,
});

// Filtro "Legal no Champions": valor = ID do formato do Champions; a regulation vai na etiqueta.
export const CHAMPIONS_FILTER = 'champions';

/** O filtro do roster legal de um formato do Champions (linha de champions_formats). */
export const championsFilter = (format) => ({
  type: CHAMPIONS_FILTER,
  value: format.id,
  label: `Legal no Champions (Reg ${format.regulation})`,
});

// Tipos em que só um valor faz sentido por vez: escolher "Sem Gigantamax" substitui "Com Gigantamax".
export const SINGLE_VALUE_FILTERS = new Set(['gmax', 'builds', 'smogon', 'gender', 'fossil', CHAMPIONS_FILTER, LOCATION_FILTER]);
// Um Pokémon tem no máximo dois tipos e o filtro exige todos: um terceiro tipo só esvaziaria a grade.
export const MAX_TYPE_FILTERS = 2;

export const typeFilterCount = (filters) => filters.reduce((count, filter) => count + (filter.type === 'type' ? 1 : 0), 0);

/** Os filtros ativos com `filter` acrescentado; devolve `filters` sem mudança se ele já está ou não cabe. */
export function withFilter(filters, filter) {
  const key = filterKey(filter);
  if (filters.some((f) => filterKey(f) === key)) return filters;
  if (filter.type === 'type' && typeFilterCount(filters) >= MAX_TYPE_FILTERS) return filters;
  const kept = SINGLE_VALUE_FILTERS.has(filter.type) ? filters.filter((f) => f.type !== filter.type) : filters;
  return [...kept, filter];
}

/**
 * Etiqueta da pílula do filtro. A de tipo é refeita no idioma `typeLabel` dá, porque o idioma pode mudar depois que o
 * filtro foi criado; a de região, pelas formas estarem ou não na grade (`formsShown`); as demais são as guardadas no
 * próprio filtro.
 */
export function filterLabel(filter, typeLabel, { formsShown = true } = {}) {
  if (filter.type === 'type') return `${LABEL_PREFIX.type}: ${typeLabel(filter.value)}`;
  if (filter.type === 'region' && !formsShown) {
    return FIXED_FILTERS.region.find((option) => option.value === filter.value)?.speciesLabel ?? filter.label;
  }
  return filter.label;
}

/** Cria o objeto de filtro com a etiqueta da pílula (a de tipo em português; filterLabel a mostra no idioma escolhido). */
export function createFilter(type, value) {
  if (type === 'generation') {
    return { type, value, label: GENERATIONS.find((g) => g.value === value)?.label ?? `${value}ª geração` };
  }
  if (FIXED_FILTERS[type]) {
    return { type, value, label: FIXED_FILTERS[type].find((option) => option.value === value)?.label ?? value };
  }
  const name = type === 'eggGroup' ? eggGroupLabel(value) : type === 'type' ? typeLabel(value, 'pt') : formatSlug(value);
  return { type, value, label: `${LABEL_PREFIX[type]}: ${name}` };
}
