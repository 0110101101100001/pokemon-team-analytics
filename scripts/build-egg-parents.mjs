// Gera frontend/public/data/egg-parents/<golpe>.json: em cada jogo, quem conhece o golpe para passá-lo por ovo.
// Só para os golpes que algum Pokémon aprende por ovo. A ficha cruza esta lista com os parceiros de grupo de ovo
// (utils/breeding.js) para mostrar os pais possíveis de um golpe de ovo.
//
// Formato: { "<version group>": [[<id da espécie>, <como aprende>], ...] }, por id. "Como aprende" é o nível (0 = ao
// evoluir), "e" (por ovo, em uma corrente de pais), "m" (máquina) ou "t" (tutor), nessa ordem de preferência.
// Só as formas padrão (id ≤ DEX_SIZE): o id do Pokémon é o da espécie.
// Uso: node scripts/build-egg-parents.mjs

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const OUTPUT_DIR = fileURLToPath(new URL('../frontend/public/data/egg-parents/', import.meta.url));
const DEX_SIZE = 1025;

// pokemon_move_methods.csv
const LEVEL_UP = '1';
const EGG = new Set(['2', '6']);
const TUTOR = '3';
const MACHINE = '4';

async function readCsv(name) {
  const response = await fetch(`${CSV_BASE}/${name}.csv`);
  if (!response.ok) throw new Error(`${response.status} ${name}.csv`);
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const columns = header.split(',');
  return lines.map((line) => {
    const values = line.split(',');
    return Object.fromEntries(columns.map((column, index) => [column, values[index]]));
  });
}

const [pokemonMoves, moves, versionGroups] = await Promise.all(['pokemon_moves', 'moves', 'version_groups'].map(readCsv));
const moveName = new Map(moves.map((row) => [row.id, row.identifier]));
const groupName = new Map(versionGroups.map((row) => [row.id, row.identifier]));

// Menor é melhor: nível (0–100), depois ovo, máquina e tutor.
const RANK = { e: 1000, m: 1001, t: 1002 };
const rankOf = (way) => (typeof way === 'number' ? way : RANK[way]);
// Por ovo o nível 0 (evolução) vem depois do 1, como na ficha.
const levelRank = (level) => (level === 0 ? 1.5 : level);

const eggMoves = new Set(pokemonMoves.filter((row) => EGG.has(row.pokemon_move_method_id)).map((row) => row.move_id));

// golpe → version group → id → como aprende
const index = new Map();
for (const row of pokemonMoves) {
  const id = Number(row.pokemon_id);
  if (id > DEX_SIZE || !eggMoves.has(row.move_id)) continue;
  const method = row.pokemon_move_method_id;
  let way;
  if (method === LEVEL_UP) way = Number(row.level);
  else if (EGG.has(method)) way = 'e';
  else if (method === MACHINE) way = 'm';
  else if (method === TUTOR) way = 't';
  else continue;
  const move = moveName.get(row.move_id);
  const group = groupName.get(row.version_group_id);
  if (!move || !group) continue;
  const byGroup = index.get(move) ?? new Map();
  index.set(move, byGroup);
  const byPokemon = byGroup.get(group) ?? new Map();
  byGroup.set(group, byPokemon);
  const current = byPokemon.get(id);
  const better = current === undefined
    || (typeof way === 'number' && typeof current === 'number' ? levelRank(way) < levelRank(current) : rankOf(way) < rankOf(current));
  if (better) byPokemon.set(id, way);
}

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR, { recursive: true });
let bytes = 0;
for (const [move, byGroup] of index) {
  const out = {};
  for (const [group, byPokemon] of byGroup) out[group] = [...byPokemon].sort((a, b) => a[0] - b[0]);
  const json = `${JSON.stringify(out)}\n`;
  bytes += json.length;
  await writeFile(`${OUTPUT_DIR}${move}.json`, json);
}
console.log(`${index.size} golpes de ovo, ${(bytes / 1024 / 1024).toFixed(1)} MB → ${OUTPUT_DIR}`);
