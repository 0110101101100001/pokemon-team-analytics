// Descrição dos jogos (inglês, a do jogo mais recente que tem o golpe) de cada golpe, para a coluna Descrição da lista
// de golpes: public/data/move-descriptions.json, { slug: texto }. Vem das tabelas CSV da PokéAPI (moves.csv e
// move_flavor_text.csv), as mesmas que alimentam a API: duas requisições em vez de uma por golpe.
// Uso: npm run build:move-descriptions (na pasta frontend).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const ENGLISH = '9';
const OUT = fileURLToPath(new URL('../public/data/move-descriptions.json', import.meta.url));

/** Linhas de um CSV com aspas (os textos têm vírgulas e quebras de linha), como objetos pelo cabeçalho. */
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return body.filter((cells) => cells.length === header.length).map((cells) => Object.fromEntries(header.map((key, i) => [key, cells[i]])));
}

const download = async (file) => {
  const response = await fetch(`${CSV}/${file}`);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return parseCsv(await response.text());
};

const [moves, flavor] = await Promise.all([download('moves.csv'), download('move_flavor_text.csv')]);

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
