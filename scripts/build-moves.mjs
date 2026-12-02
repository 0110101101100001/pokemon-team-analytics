// Gera frontend/src/data/moves.json a partir dos CSVs oficiais da PokéAPI: todos os golpes que algum Pokémon aprende.
// A API REST só expõe os golpes um a um (quase mil pedidos); os CSVs trazem tudo de uma vez.
// Golpes Z, Max e Shadow ficam de fora: nenhum Pokémon os aprende.
// Prioridade, alvo e marcas (contato, som, soco...) vêm dos dados do Showdown: na PokéAPI as marcas param na Geração 8.
// Uso: node scripts/build-moves.mjs

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const OUTPUT = fileURLToPath(new URL('../frontend/src/data/moves.json', import.meta.url));
const SHOWDOWN_MOVES = 'https://play.pokemonshowdown.com/data/moves.json';
const DAMAGE_CLASSES = { 1: 'status', 2: 'physical', 3: 'special' };
// Marcas que a aba Movimentos filtra, na ordem em que aparecem.
const FLAGS = ['contact', 'sound', 'punch', 'bite', 'pulse'];
// Nomes que não batem só tirando os hífens.
const SHOWDOWN_ALIASES = { 'vice-grip': 'visegrip' };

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

const numberOrNull = (value) => (value === '' || value == null ? null : Number(value));

async function readShowdownMoves() {
  const response = await fetch(SHOWDOWN_MOVES);
  if (!response.ok) throw new Error(`${response.status} ${SHOWDOWN_MOVES}`);
  return response.json();
}

const [[moves, types, pokemonMoves], showdown] = await Promise.all([
  Promise.all(['moves', 'types', 'pokemon_moves'].map(readCsv)),
  readShowdownMoves(),
]);
const showdownMove = (slug) => showdown[SHOWDOWN_ALIASES[slug] ?? slug.replace(/-/g, '')];

const typeName = new Map(types.map((t) => [t.id, t.identifier]));
const learnable = new Set(pokemonMoves.map((row) => row.move_id));

const missing = [];
// [slug, tipo, categoria, poder, precisão, PP, geração, prioridade, alvo do Showdown, marcas], em ordem alfabética.
const list = moves
  .filter((move) => learnable.has(move.id))
  .map((move) => {
    const sd = showdownMove(move.identifier);
    if (!sd) missing.push(move.identifier);
    return [
    move.identifier,
    typeName.get(move.type_id) ?? null,
    DAMAGE_CLASSES[move.damage_class_id] ?? null,
    numberOrNull(move.power),
    numberOrNull(move.accuracy),
    numberOrNull(move.pp),
    Number(move.generation_id),
    sd?.priority ?? (Number(move.priority) || 0),
    sd?.target ?? null,
    FLAGS.filter((flag) => sd?.flags?.[flag]),
  ];
  })
  .sort((a, b) => a[0].localeCompare(b[0]));

await writeFile(OUTPUT, `${JSON.stringify(list)}\n`);
if (missing.length) console.warn(`Sem dados do Showdown: ${missing.join(', ')}`);
console.log(`moves.json: ${list.length} golpes → ${OUTPUT}`);
