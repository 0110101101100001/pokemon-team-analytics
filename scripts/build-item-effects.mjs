// Gera frontend/public/data/item-effects.json: { "<nome do item>": "efeito resumido" }, para a aba Itens em modo Lista.
// Pela API REST seria um pedido por item; os CSVs da PokéAPI trazem todos de uma vez. O texto é o short_effect em
// inglês e, para os itens sem ele (a maioria dos itens novos), a descrição do jogo mais recente, também em inglês:
// a PokéAPI não tem esses textos em português. São os mesmos textos que o modal do item mostra.
// Os nomes seguem build-items.mjs (cristais Z sem o sufixo "--held", cópias "--bag" fora).
// Uso: node scripts/build-item-effects.mjs

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readCsv } from './lib/csv.mjs';

const OUTPUT = fileURLToPath(new URL('../frontend/public/data/item-effects.json', import.meta.url));
const ENGLISH = '9';

const HELD_SUFFIX = /--held$/;
const isBagCopy = (name) => name.endsWith('--bag');

// Os textos têm links da PokéAPI: "[HP]{mechanic:hp}" vira "HP"; "[]{move:thunder}" (rótulo vazio) vira "thunder".
const cleanProse = (text) =>
  text
    .replace(/\[([^\]]*)\]\{[^:}]+:([^}]+)\}/g, (_, label, slug) => label || slug.replace(/-/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const [items, prose, flavorTexts, versionGroups] = await Promise.all(
  ['items', 'item_prose', 'item_flavor_text', 'version_groups'].map(readCsv),
);
const nameById = new Map(
  items.filter((item) => !isBagCopy(item.identifier)).map((item) => [item.id, item.identifier.replace(HELD_SUFFIX, '')]),
);

const effects = {};
for (const entry of prose) {
  const name = nameById.get(entry.item_id);
  if (entry.local_language_id !== ENGLISH || !name || effects[name] || !entry.short_effect) continue;
  effects[name] = cleanProse(entry.short_effect);
}

// Sem short_effect: a descrição do jogo mais recente (pela ordem dos version groups).
const groupOrder = new Map(versionGroups.map((group) => [group.id, Number(group.order)]));
const latestFlavor = new Map();
for (const entry of flavorTexts) {
  const name = nameById.get(entry.item_id);
  if (entry.language_id !== ENGLISH || !name || effects[name] || !entry.flavor_text.trim()) continue;
  const order = groupOrder.get(entry.version_group_id) ?? 0;
  if ((latestFlavor.get(name)?.order ?? -1) < order) latestFlavor.set(name, { order, text: entry.flavor_text });
}
for (const [name, { text }] of latestFlavor) effects[name] = cleanProse(text.replace(/\u00ad/g, ''));

await writeFile(OUTPUT, `${JSON.stringify(effects)}\n`);
console.log(`item-effects.json: ${Object.keys(effects).length} itens → ${OUTPUT}`);
