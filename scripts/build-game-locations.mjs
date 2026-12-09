// Gera frontend/public/data/game-locations/<version group>.json: os locais de cada jogo e os Pokémon que aparecem
// em cada um. É o filtro "Local" da Pokédex regional. Pela API REST isso seria uma requisição por área do jogo.
//
// Formato: [[<slug do local>, <nome em inglês>, [<id do Pokémon>, ...]], ...], na ordem dos nomes (Route 2 antes de
// Route 10). As áreas de um local (andares, partes de uma rota) entram juntas no local. Os ids são os da PokéAPI,
// formas incluídas (o Rattata de Alola é 10091).
//
// Gera também frontend/public/data/wild-by-version.json: { "<versão>": [<id do Pokémon>, ...] }, quem aparece
// selvagem em cada versão. O "Segurado por" dos itens usa para tirar quem só segura o item em um jogo em que não aparece
// (a PokéAPI dá a Dragon Scale do Dratini em Emerald, onde não há Dratini selvagem).
// Uso: node scripts/build-game-locations.mjs

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const OUTPUT_DIR = fileURLToPath(new URL('../frontend/public/data/game-locations/', import.meta.url));
const WILD_OUTPUT = fileURLToPath(new URL('../frontend/public/data/wild-by-version.json', import.meta.url));
const ENGLISH = '9';

async function readCsv(name) {
  const response = await fetch(`${CSV_BASE}/${name}.csv`);
  if (!response.ok) throw new Error(`${response.status} ${name}.csv`);
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const columns = header.split(',');
  // Nomes com vírgula vêm entre aspas ("Route 1, Kanto" não existe, mas "Mt. Coronet, 1F" sim).
  const split = (line) => line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, columns.length)
    .map((cell) => cell.replace(/,$/, '').replace(/^"(.*)"$/, '$1').replace(/""/g, '"'));
  return lines.map((line) => {
    const values = split(line);
    return Object.fromEntries(columns.map((column, index) => [column, values[index]]));
  });
}

const [encounters, versions, versionGroups, areas, locations, locationNames] = await Promise.all(
  ['encounters', 'versions', 'version_groups', 'location_areas', 'locations', 'location_names'].map(readCsv),
);

const groupOfVersion = new Map(versions.map((row) => [row.id, row.version_group_id]));
const versionSlug = new Map(versions.map((row) => [row.id, row.identifier]));
const groupSlug = new Map(versionGroups.map((row) => [row.id, row.identifier]));
const locationOfArea = new Map(areas.map((row) => [row.id, row.location_id]));
const locationSlug = new Map(locations.map((row) => [row.id, row.identifier]));
const locationName = new Map(locationNames.filter((row) => row.local_language_id === ENGLISH).map((row) => [row.location_id, row.name]));

// version group → local → Set de ids; versão → Set de ids
const index = new Map();
const wild = new Map();
for (const row of encounters) {
  const versionName = versionSlug.get(row.version_id);
  if (versionName) {
    const ids = wild.get(versionName) ?? new Set();
    ids.add(Number(row.pokemon_id));
    wild.set(versionName, ids);
  }
  const group = groupSlug.get(groupOfVersion.get(row.version_id));
  const location = locationOfArea.get(row.location_area_id);
  if (!group || !location) continue;
  const byLocation = index.get(group) ?? new Map();
  index.set(group, byLocation);
  const ids = byLocation.get(location) ?? new Set();
  ids.add(Number(row.pokemon_id));
  byLocation.set(location, ids);
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR, { recursive: true });
for (const [group, byLocation] of index) {
  const out = [...byLocation]
    .map(([location, ids]) => [
      locationSlug.get(location),
      locationName.get(location) ?? locationSlug.get(location),
      [...ids].sort((a, b) => a - b),
    ])
    .sort((a, b) => collator.compare(a[1], b[1]));
  await writeFile(`${OUTPUT_DIR}${group}.json`, `${JSON.stringify(out)}\n`);
  console.log(`${group}: ${out.length} locais`);
}

const wildOut = Object.fromEntries([...wild].map(([version, ids]) => [version, [...ids].sort((a, b) => a - b)]));
await writeFile(WILD_OUTPUT, `${JSON.stringify(wildOut)}\n`);
console.log(`wild-by-version.json: ${wild.size} versões`);
