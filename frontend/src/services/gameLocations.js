import { fetchStaticJson } from './staticData';

// Locais de cada jogo e os Pokémon de cada um, em public/data/game-locations/<version group>.json
// (scripts/build-game-locations.mjs). As DLCs entram no jogo base, como no filtro de golpes da ficha.
const EXTRA_GROUPS = {
  'sword-shield': ['the-isle-of-armor', 'the-crown-tundra'],
};

const requests = new Map();

/**
 * Os locais do jogo (id de data/games.js), como [{ slug, name, ids }], na ordem dos nomes. [] quando a PokéAPI não
 * tem encontros do jogo (Scarlet/Violet, Legends, BDSP).
 */
export function fetchGameLocations(gameId) {
  let pending = requests.get(gameId);
  if (!pending) {
    const groups = [gameId, ...(EXTRA_GROUPS[gameId] ?? [])];
    pending = Promise.all(groups.map((group) => fetchStaticJson(`game-locations/${group}.json`).then((data) => data ?? [])))
      .then((files) => mergeLocations(files.flat()));
    pending.catch(() => requests.delete(gameId));
    requests.set(gameId, pending);
  }
  return pending;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** As linhas [slug, nome, ids] dos arquivos em um local só por slug, na ordem dos nomes. */
export function mergeLocations(rows) {
  const bySlug = new Map();
  for (const [slug, name, ids] of rows) {
    const location = bySlug.get(slug) ?? { slug, name, ids: new Set() };
    for (const id of ids) location.ids.add(id);
    bySlug.set(slug, location);
  }
  return [...bySlug.values()]
    .map((location) => ({ ...location, ids: [...location.ids] }))
    .sort((a, b) => collator.compare(a.name, b.name));
}

/**
 * Os ids da grade que aparecem no local: os da PokéAPI e, para cada forma (Rattata de Alola), também a espécie,
 * para o filtro valer com as formas escondidas. `entries` são as entradas da Pokédex (id e número da espécie).
 */
export function locationPokemonIds(location, entries) {
  const numberOf = new Map(entries.map((entry) => [entry.id, entry.number]));
  const ids = new Set(location?.ids ?? []);
  for (const id of location?.ids ?? []) {
    const number = numberOf.get(id);
    if (number) ids.add(number);
  }
  return ids;
}
