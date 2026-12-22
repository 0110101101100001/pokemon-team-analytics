import { supabase } from './supabase';
import { HIDDEN_ITEM_CATEGORIES } from '../data/itemCategories';
import { readCached, writeCached } from './persistentCache';
import { evolutionsByItem } from '../utils/itemData';
import { movePowerOf } from '../utils/movePower';
import { SPRITES_BASE, spriteCdnUrl } from './sprites';
import { tidyEffectText } from '../utils/effectText';
import { fetchStaticJson } from './staticData';

export { movePowerOf };

const POKEAPI_BASE = 'https://pokeapi.co/api/v2';

// VITE_API_URL é a origem do backend em produção (ex.: https://api.exemplo.com).
// Sem ela, usa o caminho relativo /api, servido pelo proxy do Vite em desenvolvimento.
// Aceita a variável com ou sem barra final e com ou sem o sufixo /api.
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '').replace(/\/api$/, '');
const BACKEND_BASE = `${API_ORIGIN}/api`;

const responseCache = new Map();

async function fetchJson(url) {
  const stored = await readCached(url);
  if (stored !== undefined) return stored;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const data = await res.json();
  writeCached(url, data);
  return data;
}

/** Uma requisição por URL na sessão (memória) e entre visitas (IndexedDB); uma falha não fica em cache. */
function cachedJson(url) {
  let pending = responseCache.get(url);
  if (!pending) {
    pending = fetchJson(url);
    pending.catch(() => responseCache.delete(url));
    responseCache.set(url, pending);
  }
  return pending;
}

const idFromUrl = (url) => Number(url.split('/').filter(Boolean).pop());

// Os 18 tipos vêm da tabela de tipos (data/typeChart.js), a fonte única; o re-export mantém os imports antigos.
export { TYPE_NAMES } from '../data/typeChart';

// Variedades, espécies, tipos e grupos de ovos vêm de um índice estático (scripts/build-pokedex-index.mjs):
// um arquivo de ~80 KB com cache imutável no lugar de mais de 40 requisições à PokéAPI por visita.
let pokedexIndex = null;
const loadPokedexIndex = () => {
  pokedexIndex ??= import('../data/pokedex-index.json').then((module) => module.default).catch((error) => {
    pokedexIndex = null;
    throw error;
  });
  return pokedexIndex;
};

const asNamedResources = (entries, resource) =>
  entries.map(([id, name]) => ({ name, url: `${POKEAPI_BASE}/${resource}/${id}/` }));

/** Mapa id → [tipo1, tipo2] para todos os Pokémon e formas. */
export const fetchTypeIndex = () =>
  loadPokedexIndex().then((index) => new Map(Object.entries(index.types).map(([id, types]) => [Number(id), types])));

/** Todas as variedades do índice como { id, name, types }, inclusive as que a lista da Pokédex deixa de fora. */
export const fetchVarieties = () =>
  loadPokedexIndex().then((index) => index.pokemon.map(([id, name]) => ({ id, name, types: index.types[id] ?? [] })));

/** Todas as variedades (Pokémon base e formas alternativas) como { name, url }. */
export const fetchPokemonList = () =>
  loadPokedexIndex().then((index) => asNamedResources(index.pokemon, 'pokemon'));

// Ids ≥ 10000 são entradas fora dos jogos principais (golpes Shadow, habilidades de spin-offs).
const MAIN_SERIES_MAX_ID = 10000;

const fetchNamedList = (url) =>
  cachedJson(url).then((data) =>
    data.results.filter((r) => idFromUrl(r.url) < MAIN_SERIES_MAX_ID).map((r) => r.name));

export const fetchAbilityNames = () => fetchNamedList(`${POKEAPI_BASE}/ability?limit=500`);
export const fetchMoveNames = () => fetchNamedList(`${POKEAPI_BASE}/move?limit=1500`);

/** { names, index }: os nomes dos grupos de ovos e um mapa id da espécie → [grupos]. */
export async function fetchEggGroupIndex() {
  const { eggGroups } = await loadPokedexIndex();
  const index = new Map(
    Object.entries(eggGroups.bySpecies).map(([id, groups]) => [Number(id), groups.map((g) => eggGroups.names[g])]),
  );
  return { names: eggGroups.names, index };
}

/** Nomes das espécies sem gênero (Magnemite, Bronzor…): só cruzam com Ditto. */
export const fetchGenderlessSpecies = () =>
  cachedJson(`${POKEAPI_BASE}/gender/genderless`)
    .then((data) => new Set(data.pokemon_species_details.map((detail) => detail.pokemon_species.name)));

/** Ids de todos os Pokémon com a habilidade (normal ou oculta). */
export const fetchPokemonIdsWithAbility = (ability) =>
  cachedJson(`${POKEAPI_BASE}/ability/${encodeURIComponent(ability)}`)
    .then((data) => new Set(data.pokemon.map((p) => idFromUrl(p.pokemon.url))));

/** Ids de todos os Pokémon que aprendem o golpe em algum jogo. */
export const fetchPokemonIdsLearningMove = (move) =>
  cachedJson(`${POKEAPI_BASE}/move/${encodeURIComponent(move)}`)
    .then((data) => new Set(data.learned_by_pokemon.map((p) => idFromUrl(p.url))));

/** Todos os Pokémon (formas incluídas) que aprendem o golpe em algum jogo, como { name, id }. */
export const fetchMoveLearners = (move) =>
  cachedJson(`${POKEAPI_BASE}/move/${encodeURIComponent(move)}`)
    .then((data) => data.learned_by_pokemon.map((p) => ({ name: p.name, id: idFromUrl(p.url) })));

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Formas de batalha de uma variedade: Megas ("charizard-mega-x") e Primal ("kyogre-primal").
 * Elas ficam fora da grade da Pokédex; aqui vêm da mesma lista de variedades, já em cache.
 */
export async function fetchBattleForms(name) {
  const pattern = new RegExp(`^${escapeRegExp(name)}-(mega(-[a-z])?|primal)$`);
  const list = await fetchPokemonList();
  return list.filter((entry) => pattern.test(entry.name)).map((entry) => entry.name);
}

/** Todas as espécies como { name, url }; o id da espécie é o número na Pokédex nacional. */
export const fetchSpeciesList = () =>
  loadPokedexIndex().then((index) => asNamedResources(index.species, 'pokemon-species'));

/** Mapa número nacional → número na Pokédex regional (`slug` de /pokedex, ex.: "paldea"). */
export const fetchRegionalDex = (slug) =>
  cachedJson(`${POKEAPI_BASE}/pokedex/${encodeURIComponent(slug)}`).then(
    (data) => new Map(data.pokemon_entries.map((entry) => [idFromUrl(entry.pokemon_species.url), entry.entry_number])),
  );

export const fetchPokemonDetail = (nameOrId) =>
  cachedJson(`${POKEAPI_BASE}/pokemon/${encodeURIComponent(nameOrId)}`);

export const fetchPokemonSpecies = (nameOrId) =>
  cachedJson(`${POKEAPI_BASE}/pokemon-species/${encodeURIComponent(nameOrId)}`).catch(() => null);

const LOGIN_REQUIRED = 'Sua sessão terminou. Entre de novo na sua conta.';
// O servidor gratuito dorme: a primeira resposta leva até 1 minuto.
const RECOMMEND_TIMEOUT_MS = 90_000;

/**
 * Recomendação do modelo de afinidade do backend. `team`: de 1 a 5 nomes no formato da Smogon; `tier`: o tier da Smogon
 * ou, com `champions`, o ID do formato. O erro já traz a mensagem para a tela.
 */
export async function fetchTeamRecommendation({ team, tier, champions = false, limit = 10 }) {
  // getSession renova o access token quando está expirado.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error(LOGIN_REQUIRED);

  const response = await fetch(`${BACKEND_BASE}/recommend`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ team, limit, ...(champions ? { ruleset: 'champions', format: tier } : { tier }) }),
    signal: AbortSignal.timeout(RECOMMEND_TIMEOUT_MS),
  }).catch(() => {
    throw new Error('O servidor não respondeu.');
  });

  if (response.status === 401) throw new Error(LOGIN_REQUIRED);
  if (response.status === 429) throw new Error('Foram muitas consultas seguidas. Espere um minuto.');
  if (!response.ok) throw new Error('O modelo não conseguiu responder agora.');
  return response.json();
}

export { SPRITES_BASE, spriteCdnUrl };

export function officialSpriteUrl(nameOrId) {
  return `${SPRITES_BASE}/pokemon/other/official-artwork/${nameOrId}.png`;
}

// A arte oficial e o HOME da grade são miniaturas de 192 px servidas pelo próprio site (scripts/build-grid-sprites.mjs):
// os originais pesam ~120 KB e não acompanham a rolagem. Um id sem miniatura cai na pixel art (useGridSprite).
const GRID_FOLDERS = { official: 'oficial', home: 'home' };

/** Sprite dos cards e da Lista da Pokédex no estilo das Preferências (GRID_SPRITE_STYLES). */
export function gridSpriteUrl(id, style = '2d') {
  const folder = GRID_FOLDERS[style];
  return folder ? `/sprites/grade/${folder}/${id}.webp` : thumbnailSpriteUrl(id);
}

/**
 * Sprite 2D animado de Black/White (GIF em pixel art), normal ou shiny.
 * A geração V só tem sprites até o nº 649.
 */
export function animatedSpriteUrl(id, { shiny = false } = {}) {
  return `${SPRITES_BASE}/pokemon/versions/generation-v/black-white/animated/${shiny ? 'shiny/' : ''}${id}.gif`;
}

export function thumbnailSpriteUrl(nameOrId, { shiny = false } = {}) {
  return `${SPRITES_BASE}/pokemon/${shiny ? 'shiny/' : ''}${nameOrId}.png`;
}

export const TIERS = [
  { value: 'gen9ou', label: 'OU - Overused' },
  { value: 'gen9uu', label: 'UU - Underused' },
  { value: 'gen9ubers', label: 'Ubers' },
  { value: 'gen9ru', label: 'RU - Rarely Used' },
  { value: 'gen9nu', label: 'NU - Never Used' },
  { value: 'gen9lc', label: 'LC - Little Cup' },
  { value: 'gen9doublesou', label: 'DOU - Doubles OU' },
];

export const fetchEvolutionChain = (url) => cachedJson(url).catch(() => null);

export const fetchPokemonEncounters = (id) =>
  cachedJson(`${POKEAPI_BASE}/pokemon/${encodeURIComponent(id)}/encounters`);

export const fetchMove = (moveUrlOrName) =>
  cachedJson(
    moveUrlOrName.startsWith('http')
      ? moveUrlOrName
      : `${POKEAPI_BASE}/move/${encodeURIComponent(moveUrlOrName)}`,
  ).catch(() => null);

// Golpes de vários acertos que a PokéAPI publica sem `meta.min_hits`/`max_hits`.
const MULTI_HIT_FALLBACK = { 'population-bomb': [1, 10], 'triple-dive': [3, 3], 'twin-beam': [2, 2], 'tachyon-cutter': [2, 2] };
// Dreno e recuo dos golpes da Geração 9, que a PokéAPI publica sem `meta`.
const DRAIN_FALLBACK = { 'bitter-blade': 50, 'matcha-gotcha': 50, 'wave-crash': -33 };

/**
 * O essencial de um golpe para cobertura e cálculo de dano; null se o golpe não existir.
 * `effectChance` marca golpes com efeito secundário (Sheer Force); `minHits`/`maxHits` só
 * aparecem nos golpes de vários acertos.
 */
const STAT_KEYS_BY_NAME = { attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe' };

/**
 * O que o golpe faz além do dano, como a PokéAPI publica (meta, stat_changes, target). Chances 0 valem como certas:
 * a PokéAPI usa 0 nos golpes de status, em que o efeito sempre acontece.
 */
export const moveEffectsOf = (data) => ({
  target: data.target?.name ?? null,
  // A PokéAPI já escreveu "damage+raise" e hoje escreve "damage-raise": vale a forma com hífen.
  category: data.meta?.category?.name.replace(/\+/g, '-') ?? null,
  statChanges: (data.stat_changes ?? [])
    .map(({ change, stat }) => ({ stat: STAT_KEYS_BY_NAME[stat.name], change }))
    .filter((entry) => entry.stat),
  statChance: data.meta?.stat_chance ?? 0,
  ailment: data.meta?.ailment?.name && data.meta.ailment.name !== 'none' ? data.meta.ailment.name : null,
  ailmentChance: data.meta?.ailment_chance ?? 0,
  healing: data.meta?.healing ?? 0,
  drain: data.meta?.drain ?? DRAIN_FALLBACK[data.name] ?? 0,
  flinchChance: data.meta?.flinch_chance ?? 0,
});

export const fetchMoveSummary = (slug) =>
  fetchMove(slug).then((data) => {
    if (!data) return null;
    const [minHits, maxHits] = MULTI_HIT_FALLBACK[data.name] ?? [data.meta?.min_hits, data.meta?.max_hits];
    return {
      slug: data.name,
      type: data.type.name,
      damageClass: data.damage_class.name,
      power: movePowerOf(data),
      priority: data.priority ?? 0,
      effectChance: data.effect_chance ?? null,
      ...(maxHits > 1 && { minHits, maxHits }),
      effects: moveEffectsOf(data),
    };
  });

/* ---------------------------------------------------------------- itens */

// Os cristais Z aparecem duas vezes ("-z--held" e "-z--bag"); fica só o segurado, sem o sufixo.
const HELD_SUFFIX = /--held$/;
const isBagCopy = (name) => name.endsWith('--bag');

/** Nomes de todos os itens, em uma requisição só (sugestões do campo de item). */
export const fetchItemNames = () =>
  cachedJson(`${POKEAPI_BASE}/item?limit=3000`).then((data) =>
    data.results.filter((item) => !isBagCopy(item.name)).map((item) => item.name.replace(HELD_SUFFIX, '')));

/**
 * Os itens relevantes como { name, id, category, pocket }, sem as categorias de HIDDEN_ITEM_CATEGORIES.
 * Vêm de um índice estático (scripts/build-items.mjs), baixado só ao abrir a aba: pela API REST a categoria
 * de cada item custaria uma requisição por categoria.
 */
export async function fetchItemIndex() {
  const { categories, items } = (await import('../data/items.json')).default;
  return items
    .map(([id, name, categoryIndex]) => ({ name, id, category: categories[categoryIndex][0], pocket: categories[categoryIndex][1] }))
    .filter((item) => !HIDDEN_ITEM_CATEGORIES.has(item.category));
}

/* ---------------------------------------------------------------- golpes e habilidades (textos) */

// A PokéAPI grafa os códigos de idioma em minúsculas ("pt-br"), por isso a comparação ignora caixa. Sem texto em
// português, vale o inglês.
const LANGUAGE_PRIORITY = ['pt-br', 'pt', 'en'];
const HTML_LANG = { 'pt-br': 'pt-BR', pt: 'pt-BR', en: 'en' };

// Os textos dos jogos trazem hifens opcionais e quebras de linha do layout original;
// só as linhas em branco (parágrafos) são mantidas.
const cleanGameText = (text) =>
  text
    .replace(/­/g, '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');

/**
 * Escolhe o texto em pt-BR, depois pt e inglês. Dentro do idioma vale a entrada mais recente (as listas vêm
 * em ordem cronológica de jogo). `lang` é o código HTML do texto; `translated` é true só em português.
 */
function pickLocalized(entries, field, languages = LANGUAGE_PRIORITY) {
  for (const language of languages) {
    const entry = entries?.findLast((e) => e.language.name.toLowerCase() === language && e[field]);
    if (entry) {
      return { text: tidyEffectText(cleanGameText(entry[field])), lang: HTML_LANG[language], translated: HTML_LANG[language] === 'pt-BR' };
    }
  }
  return null;
}

// Nomes de golpes, itens e habilidades ficam em inglês, como no competitivo.
const englishName = (names) => pickLocalized(names, 'name', ['en']);

/** "King's Shield" → "kings-shield", "As One (Glastrier)" → "as-one-glastrier"; slugs passam intactos. */
export const toPokeApiSlug = (name) =>
  name.toLowerCase().replace(/['’.:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const fallbackName = (slug) => ({ text: slug.replace(/-/g, ' '), lang: 'en', translated: false });

/**
 * Efeito curto de um golpe (dados brutos de fetchMove) para a linha expandida das tabelas: { text, lang }, em pt,
 * es ou inglês, com a chance do efeito secundário já no texto; null sem texto.
 */
export function moveShortEffect(data) {
  const entry = pickLocalized(data?.effect_entries, 'short_effect');
  return entry && { ...entry, text: entry.text.replace(/\$effect_chance/g, data.effect_chance ?? '') };
}

/** Dados de um golpe prontos para exibição. Rejeita se o golpe não existir. */
export async function fetchMoveInfo(slug) {
  const data = await cachedJson(`${POKEAPI_BASE}/move/${encodeURIComponent(moveSlug(slug))}`);
  // "$effect_chance" é o marcador da PokéAPI para a chance do efeito secundário.
  const withChance = (entry) =>
    entry && { ...entry, text: entry.text.replace(/\$effect_chance/g, data.effect_chance ?? '') };

  return {
    kind: 'move',
    name: englishName(data.names) ?? fallbackName(slug),
    description: pickLocalized(data.flavor_text_entries, 'flavor_text'),
    shortEffect: withChance(pickLocalized(data.effect_entries, 'short_effect')),
    effect: withChance(pickLocalized(data.effect_entries, 'effect')),
    type: data.type?.name ?? null,
    damageClass: data.damage_class?.name ?? null,
    power: movePowerOf(data),
    accuracy: data.accuracy,
    pp: data.pp,
    priority: data.priority,
    effectChance: data.effect_chance,
    target: data.target?.name ?? null,
    generation: data.generation?.name ?? null,
  };
}

// Na PokéAPI os cristais Z têm duas entradas; a segurada em batalha é "<nome>-z--held".
const itemSlug = (slug) => (slug.endsWith('-z') ? `${slug}--held` : slug);

// "Hidden Power Fire" é o golpe Hidden Power com o tipo já escolhido.
const moveSlug = (slug) => (slug.startsWith('hidden-power-') ? 'hidden-power' : slug);

/** Ícone de um item a partir do nome de exibição ("Heavy-Duty Boots"). */
export const itemSpriteUrl = (name) =>
  `${SPRITES_BASE}/items/${itemSlug(toPokeApiSlug(name))}.png`;

/** Dados de um item prontos para exibição. Rejeita se o item não existir na PokéAPI. */
export async function fetchItemInfo(slug) {
  const data = await cachedJson(`${POKEAPI_BASE}/item/${encodeURIComponent(itemSlug(slug))}`);
  return {
    kind: 'item',
    name: englishName(data.names) ?? fallbackName(slug),
    // Nos itens o texto do jogo vem em `text`, não em `flavor_text`.
    description: pickLocalized(data.flavor_text_entries, 'text'),
    shortEffect: pickLocalized(data.effect_entries, 'short_effect'),
    effect: pickLocalized(data.effect_entries, 'effect'),
    sprite: spriteCdnUrl(data.sprites?.default) ?? null,
    category: data.category?.name ?? null,
    // Poder e efeito extra do Fling, e os atributos ("consumable", "usable-in-battle"...).
    flingPower: data.fling_power ?? null,
    flingEffect: data.fling_effect?.name ?? null,
    attributes: (data.attributes ?? []).map((attribute) => attribute.name),
    // utils/encounters só vem quando um item é aberto: fica fora do pacote inicial.
    heldBy: (await import('../utils/encounters')).groupHeldByVersion(
      data.held_by_pokemon,
      await fetchStaticJson('wild-by-version.json').catch(() => null),
    ),
    evolutions: await evolutionsByItem(data.name),
  };
}

/** Dados de uma habilidade prontos para exibição. Rejeita se a habilidade não existir. */
export async function fetchAbilityInfo(slug) {
  const data = await cachedJson(`${POKEAPI_BASE}/ability/${encodeURIComponent(slug)}`);
  return {
    kind: 'ability',
    name: englishName(data.names) ?? fallbackName(slug),
    description: pickLocalized(data.flavor_text_entries, 'flavor_text'),
    shortEffect: pickLocalized(data.effect_entries, 'short_effect'),
    effect: pickLocalized(data.effect_entries, 'effect'),
    generation: data.generation?.name ?? null,
    pokemonCount: data.pokemon?.length ?? 0,
    // Efeitos antigos: cada um vale até o version group em que mudou. A PokéAPI lista do mais antigo ao mais
    // recente; aqui vem do mais recente ao mais antigo, logo depois do efeito atual.
    changes: (data.effect_changes ?? [])
      .map((change) => ({ versionGroup: change.version_group?.name ?? null, effect: pickLocalized(change.effect_entries, 'effect') }))
      .filter((change) => change.effect)
      .reverse(),
  };
}
