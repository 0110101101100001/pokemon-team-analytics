// Miniaturas da arte oficial e do HOME para os cards e a Lista da Pokédex (gridSpriteUrl em src/services/api.js).
// Os originais da PokéAPI têm 475 e 512 px (~120 KB cada) e aparecem com uns 90 px no card: ao rolar a grade, o
// download não acompanha. Aqui cada um é recortado nos pixels opacos e reduzido para caber em 192 px (o dobro do maior
// card, para telas de alta densidade), em WebP: uns 10 KB.
// Gera public/sprites/grade/<estilo>/<id>.webp; um id que falte aqui cai na pixel art no card (useGridSprite).
// Uso: npm run build:grid-sprites (na pasta frontend). Só baixa o que ainda não existe; para refazer tudo, apague a pasta.
import sharp from 'sharp';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT = `${ROOT}public/sprites/grade`;
const SIZE = 192;
const CONCURRENCY = 12;
const REPO = 'PokeAPI/sprites';
const CDN = `https://cdn.jsdelivr.net/gh/${REPO}@master`;
const RAW = `https://raw.githubusercontent.com/${REPO}/master`;

// Pasta de saída de cada estilo e o diretório de origem no repositório.
const STYLES = [
  { name: 'oficial', path: 'sprites/pokemon/other/official-artwork' },
  { name: 'home', path: 'sprites/pokemon/other/home' },
];

async function json(url) {
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`${response.status} em ${url}`);
  return response.json();
}

/** Os ids com PNG na raiz do diretório (sem shiny nem fêmea), pela árvore do GitHub. */
async function idsIn(path) {
  let sha = (await json(`https://api.github.com/repos/${REPO}/commits/master`)).commit.tree.sha;
  for (const part of path.split('/')) {
    const tree = await json(`https://api.github.com/repos/${REPO}/git/trees/${sha}`);
    sha = tree.tree.find((entry) => entry.path === part && entry.type === 'tree').sha;
  }
  const { tree } = await json(`https://api.github.com/repos/${REPO}/git/trees/${sha}`);
  return tree.map((entry) => entry.path.match(/^(\d+)\.png$/)?.[1]).filter(Boolean);
}

// O jsDelivr recusa com 403 o que ainda não tem em cache (o repositório passa do limite dele); aí vai pelo GitHub.
async function download(path) {
  for (const base of [CDN, RAW]) {
    const response = await fetch(`${base}/${path}`);
    if (response.ok) return Buffer.from(await response.arrayBuffer());
  }
  throw new Error(`não baixou ${path}`);
}

async function thumbnail(source) {
  return sharp(source)
    .trim({ threshold: 0 })
    .resize(SIZE, SIZE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toBuffer();
}

async function pool(items, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) await worker(items[next++]);
  }));
}

for (const style of STYLES) {
  const folder = `${OUTPUT}/${style.name}`;
  mkdirSync(folder, { recursive: true });
  const ids = (await idsIn(style.path)).filter((id) => !existsSync(`${folder}/${id}.webp`));
  let done = 0;
  const failed = [];
  await pool(ids, async (id) => {
    try {
      writeFileSync(`${folder}/${id}.webp`, await thumbnail(await download(`${style.path}/${id}.png`)));
    } catch (error) {
      failed.push(`${id} (${error.message})`);
    }
    done += 1;
    if (done % 200 === 0) console.log(`${style.name}: ${done}/${ids.length}`);
  });
  console.log(`${style.name}: ${ids.length - failed.length} geradas${failed.length ? `, falharam: ${failed.join(', ')}` : ''}`);
}
