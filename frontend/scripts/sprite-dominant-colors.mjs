/*
  Cor dominante do sprite de cada Pokémon (e forma), para a mancha atrás dele. Grava src/data/spriteColors.json e o
  relatório docs/blob-adjustments.md. Uso: `node scripts/sprite-dominant-colors.mjs [--only-missing]`.
  - Baixa o sprite padrão do repositório PokeAPI/sprites uma vez e guarda em scripts/.cache/sprites (idempotente).
  - Só pixels com alfa > 200; descarta cinzas (saturação < 0,15) e quase branco/preto; agrupa por matiz e escolhe o
    grupo de maior peso (frequência × saturação). Sprite quase todo acinzentado fica sem entrada: o site usa o tipo.
  - A mancha é color-mix(cor 26%, superfície). Para cada modo (temas claros e escuros), se em alguma superfície a mancha
    não chegar a 1,15:1 com a superfície ou 1,4:1 com a cor, ela é empurrada para a tinta do tema no mínimo necessário.
    Entrada sem ajuste: "#rrggbb"; com ajuste: ["#rrggbb", % nos claros, % nos escuros].
*/
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const CACHE = join(here, '.cache/sprites');
const OUT = join(here, '../src/data/spriteColors.json');
const REPORT = join(here, '../../docs/blob-adjustments.md');
const SPRITE = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const onlyMissing = process.argv.includes('--only-missing');
const MIX = 0.26;
const MIN_SURFACE = 1.15;
const MIN_SPRITE = 1.4;

const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const fromHex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
const mix = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));
const lum = (rgb) => {
  const l = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * l(rgb[0]) + 0.7152 * l(rgb[1]) + 0.0722 * l(rgb[2]);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

function hsv([r, g, b]) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const delta = max - Math.min(rn, gn, bn);
  let hue = 0;
  if (delta) {
    if (max === rn) hue = ((gn - bn) / delta) % 6;
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
  }
  return { h: ((hue * 60) + 360) % 360, s: max ? delta / max : 0, v: max };
}

/** Cor dominante: grupo de matiz (24 faixas) com maior frequência × saturação; média dos pixels dele. */
async function dominant(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const buckets = Array.from({ length: 24 }, () => ({ weight: 0, sum: [0, 0, 0], count: 0 }));
  let opaque = 0;
  let colorful = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] <= 200) continue;
    opaque += 1;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const { h, s, v } = hsv(rgb);
    if (s < 0.15 || v < 0.12 || (v > 0.95 && s < 0.2)) continue;
    colorful += 1;
    const bucket = buckets[Math.floor(h / 15) % 24];
    bucket.weight += s;
    bucket.count += 1;
    bucket.sum = bucket.sum.map((value, k) => value + rgb[k]);
  }
  // Predominantemente acinzentado: sem entrada (o site usa a cor do primeiro tipo).
  if (!opaque || colorful / opaque < 0.15) return null;
  const best = buckets.reduce((a, b) => (b.weight > a.weight ? b : a));
  return best.sum.map((value) => value / best.count);
}

/** Temas e as cores que a mancha usa: superfície (ou --sprite-blot), tinta e se é escuro. */
function themes() {
  const css = readFileSync(join(here, '../src/theme/themes.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/\[data-theme='([\w-]+)'\]\s*\{([^}]*)\}/g)].map(([, id, body]) => {
    const token = (name) => body.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
    return {
      id,
      dark: /color-scheme:\s*dark/.test(body),
      surface: fromHex(token('sprite-blot') ?? token('surface')),
      ink: fromHex(token('ink')),
    };
  });
}

/** Menor deslocamento (% para a tinta) que deixa a mancha legível em todos os temas do modo. */
function shiftFor(color, modeThemes) {
  for (let shift = 0; shift <= 60; shift += 2) {
    const ok = modeThemes.every(({ surface, ink }) => {
      const blob = mix(ink, mix(color, surface, MIX), shift / 100);
      return ratio(blob, surface) >= MIN_SURFACE && ratio(blob, color) >= MIN_SPRITE;
    });
    if (ok) return shift;
  }
  return 60;
}

async function download(id) {
  const file = join(CACHE, `${id}.png`);
  if (existsSync(file)) return file;
  const response = await fetch(SPRITE(id));
  if (!response.ok) return null;
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  return file;
}

mkdirSync(CACHE, { recursive: true });
const list = await (await fetch('https://pokeapi.co/api/v2/pokemon?limit=2000')).json();
const ids = list.results.map((entry) => Number(entry.url.split('/').filter(Boolean).pop()));
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const result = onlyMissing ? { ...previous } : {};
const allThemes = themes();
const light = allThemes.filter((theme) => !theme.dark);
const dark = allThemes.filter((theme) => theme.dark);
const adjusted = [];
let missing = 0;
let grey = 0;

const queue = ids.filter((id) => !onlyMissing || !(id in previous));
for (let start = 0; start < queue.length; start += 16) {
  await Promise.all(queue.slice(start, start + 16).map(async (id) => {
    const file = await download(id).catch(() => null);
    if (!file) { missing += 1; return; }
    const color = await dominant(file).catch(() => null);
    if (!color) { grey += 1; return; }
    const [l, d] = [shiftFor(color, light), shiftFor(color, dark)];
    result[id] = l || d ? [hex(color), l, d] : hex(color);
    if (l || d) adjusted.push({ id, color: hex(color), l, d });
  }));
}

const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => Number(a) - Number(b)));
writeFileSync(OUT, `${JSON.stringify(sorted)}\n`);
const names = new Map(list.results.map((entry) => [Number(entry.url.split('/').filter(Boolean).pop()), entry.name]));
adjusted.sort((a, b) => a.id - b.id);
writeFileSync(REPORT, [
  '# Manchas com a cor ajustada por contraste',
  '',
  `Gerado por \`scripts/sprite-dominant-colors.mjs\`. Mancha = cor dominante a ${MIX * 100}% sobre a superfície; exigido`,
  `${MIN_SURFACE}:1 com a superfície e ${MIN_SPRITE}:1 com a cor dominante em todos os temas do modo. O ajuste empurra a mancha`,
  'para a tinta do tema (escurece nos claros, clareia nos escuros) no mínimo necessário.',
  '',
  `${Object.keys(sorted).length} Pokémon com cor própria; ${grey} acinzentados usam a cor do tipo; ${missing} sem sprite.`,
  `${adjusted.length} ajustados (${adjusted.filter((a) => a.l).length} nos temas claros, ${adjusted.filter((a) => a.d).length} nos escuros).`,
  '',
  '| id | Pokémon | cor | claros | escuros |',
  '|---|---|---|---|---|',
  ...adjusted.map((a) => `| ${a.id} | ${names.get(a.id) ?? ''} | ${a.color} | ${a.l ? `${a.l}%` : '—'} | ${a.d ? `${a.d}%` : '—'} |`),
  '',
].join('\n'));
console.log(`${Object.keys(sorted).length} cores, ${adjusted.length} ajustadas, ${grey} cinzas, ${missing} sem sprite`);
