// Descrição dos jogos (inglês, a do jogo mais recente que tem o golpe) de cada golpe, para a coluna Descrição da lista
// de golpes: public/data/move-descriptions.json, { slug: texto }. Vem das tabelas CSV da PokéAPI (moves.csv e
// move_flavor_text.csv), as mesmas que alimentam a API: duas requisições em vez de uma por golpe.
// Uso: npm run build:move-descriptions (na pasta frontend).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readCsv } from '../../scripts/lib/csv.mjs';

const ENGLISH = '9';
const OUT = fileURLToPath(new URL('../public/data/move-descriptions.json', import.meta.url));

const [moves, flavor] = await Promise.all(['moves', 'move_flavor_text'].map(readCsv));

// O texto do maior version_group_id em inglês: o jogo mais recente. Os textos dos jogos quebram linha no meio da frase.
const latest = new Map();
for (const row of flavor) {
  if (row.language_id !== ENGLISH) continue;
  const current = latest.get(row.move_id);
  if (!current || Number(row.version_group_id) > Number(current.version_group_id)) latest.set(row.move_id, row);
}

const descriptions = {};
for (const move of moves) {
  const row = latest.get(move.id);
  if (row) descriptions[move.identifier] = row.flavor_text.replace(/[\s\u00ad]+/g, ' ').replace(/- /g, '-').trim();
}

writeFileSync(OUT, `${JSON.stringify(descriptions)}\n`);
console.log(`public/data/move-descriptions.json: ${Object.keys(descriptions).length} golpes`);
