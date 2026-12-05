// Alturas "Accurate" do PokéSprites (https://pokesprites.com/compare-heights/), tiradas dos modelos 3D: a altura em pé,
// e não o comprimento do corpo que a Pokédex dá para serpentiformes e quadrúpedes. Gera public/data/accurate-heights.json
// com { id da PokéAPI: metros } de todas as formas; a ficha compara com a altura da PokéAPI, que é a que ela mostra.
// A altura "Pokédex" do PokéSprites não serve de base: ela pode divergir da PokéAPI.
// Uso: npm run build:heights (na pasta frontend).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://pokesprites.com/data/pokemonIndex.json';
const OUTPUT = fileURLToPath(new URL('../public/data/accurate-heights.json', import.meta.url));

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`PokéSprites respondeu ${response.status}`);
const entries = await response.json();

const heights = {};
for (const entry of entries) {
  const { apiId, accurateHeightM } = entry;
  if (!Number.isInteger(apiId) || typeof accurateHeightM !== 'number' || accurateHeightM <= 0) continue;
  heights[apiId] = accurateHeightM;
}

const sorted = Object.fromEntries(Object.entries(heights).sort(([a], [b]) => a - b));
writeFileSync(OUTPUT, `${JSON.stringify(sorted)}\n`);
console.log(`${Object.keys(sorted).length} de ${entries.length} formas com altura Accurate.`);
