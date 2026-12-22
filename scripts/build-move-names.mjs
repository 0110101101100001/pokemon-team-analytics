// Gera frontend/src/data/move-names.json: o nome oficial em inglês dos golpes em que montar o nome pelo slug erra
// ("u-turn" é U-turn, "will-o-wisp" é Will-O-Wisp, "double-edge" é Double-Edge, "x-scissor" é X-Scissor).
// Só entram os que mudam: o resto o site monta pelo slug. Lido por frontend/src/utils/moveNames.js.
// Uso: node scripts/build-move-names.mjs

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readCsv } from './lib/csv.mjs';

const OUTPUT = fileURLToPath(new URL('../frontend/src/data/move-names.json', import.meta.url));
const ENGLISH = '9';

// O mesmo nome que formatSlug (frontend/src/utils/filters.js) monta.
const fromSlug = (slug) => slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

const [moves, names] = await Promise.all(['moves', 'move_names'].map(readCsv));
const slugById = new Map(moves.map((move) => [move.id, move.identifier]));
const officialNames = {};
for (const row of names) {
  const slug = slugById.get(row.move_id);
  if (row.local_language_id === ENGLISH && slug && row.name !== fromSlug(slug)) officialNames[slug] = row.name;
}
const sorted = Object.fromEntries(Object.entries(officialNames).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(OUTPUT, `${JSON.stringify(sorted)}\n`);
console.log(`move-names.json: ${Object.keys(sorted).length} nomes → ${OUTPUT}`);
