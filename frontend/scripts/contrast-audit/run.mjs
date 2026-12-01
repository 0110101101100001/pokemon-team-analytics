/*
  Executor da auditoria de contraste (dev-only): abre o site, passa por cada tema e tela, roda audit.js e, nos textos
  sobre textura/gradiente/imagem, esconde o texto, tira um print e mede o pior pixel atrás dele.
  Uso: com o `npm run dev` no ar, `node scripts/contrast-audit/run.mjs [--out ../docs/contrast-audit] [--tag antes]`.
  O Playwright não é dependência do projeto: aponte PLAYWRIGHT_PATH para uma instalação (ex.: a do cache do npx) ou
  instale-o fora do package.json. Sem ele, cole audit.js no console e chame `contrastAudit()`.
*/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith('--') ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs), []));
const BASE = args.base ?? 'http://localhost:5173/';
const OUT = resolve(args.out ?? join(here, '../../../docs/contrast-audit'));
const TAG = args.tag ?? 'atual';
const WIDTH = Number(args.width ?? 1440);

const THEMES = [...readFileSync(join(here, '../../src/theme/themes.css'), 'utf8').matchAll(/\[data-theme='([\w-]+)'\]\s*\{/g)].map((m) => m[1]);
const PAGES = [
  ['Pokédex', '#/pokedex'],
  ['Ficha do Pokémon', '#/pokedex?pokemon=venusaur'],
  ['Calculadora', '#/calculadora'],
  ['Liga', '#/treinadores'],
];

async function loadPlaywright() {
  const path = process.env.PLAYWRIGHT_PATH;
  if (path) return createRequire(pathToFileURL(join(path, 'package.json')))('playwright');
  try {
    return await import('playwright');
  } catch {
    throw new Error('Playwright não encontrado: defina PLAYWRIGHT_PATH ou use o snippet audit.js no console.');
  }
}

const luminance = ([r, g, b]) => {
  const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// O "pior caso" despreza o 1% de pixels mais extremos: antisserrilhado das bordas da caixa e grãos isolados do papel.
const WORST_PERCENTILE = 0.01;

/** Pior caso (percentil acima), menor pixel e média dos pixels atrás das letras (texto e ícones já escondidos). */
function pixelStats({ data, info }, rects, fg, scale) {
  const values = [];
  let sum = [0, 0, 0];
  let count = 0;
  for (const rect of rects) {
  const x0 = Math.max(0, Math.floor(rect.x * scale));
  const y0 = Math.max(0, Math.floor(rect.y * scale));
  const x1 = Math.min(info.width, Math.ceil((rect.x + rect.width) * scale));
  const y1 = Math.min(info.height, Math.ceil((rect.y + rect.height) * scale));
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * info.width + x) * info.channels;
      const pixel = [data[i], data[i + 1], data[i + 2]];
      values.push(ratio(fg, pixel));
      sum = sum.map((v, k) => v + pixel[k]);
      count += 1;
    }
  }
  }
  if (!count) return null;
  values.sort((a, b) => a - b);
  const worst = values[Math.floor(WORST_PERCENTILE * (values.length - 1))];
  const mean = sum.map((v) => v / count);
  return { worst, min: values[0], mean: ratio(fg, mean), meanHex: `#${mean.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}` };
}

const playwright = await loadPlaywright();
const browser = await playwright.chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: 1000 } });
const auditSource = readFileSync(join(here, 'audit.js'), 'utf8');
const results = [];

for (const [pageName, hash] of PAGES) {
  await page.goto(BASE + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.addScriptTag({ content: auditSource });
  for (const theme of THEMES) {
    await page.evaluate((id) => { document.documentElement.dataset.theme = id; }, theme);
    await page.waitForTimeout(700);
    const { rows, sample } = await page.evaluate(() => window.contrastAudit());
    if (sample.length) {
      await page.addStyleTag({ content: '[data-audit-id],[data-audit-id]>*{transition:none!important;animation:none!important}[data-audit-id]{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important}[data-audit-id]>*{visibility:hidden!important}' });
      const png = await page.screenshot();
      const raw = await sharp(png).raw().toBuffer({ resolveWithObject: true });
      const scale = raw.info.width / WIDTH;
      for (const item of sample) {
        const stats = pixelStats(raw, item.rects, item.fg, scale);
        if (!stats) continue;
        Object.assign(item.row, {
          background: `${stats.meanHex} (textura)`, ratio: Number(stats.worst.toFixed(2)), mean: Number(stats.mean.toFixed(2)),
          minPixel: Number(stats.min.toFixed(2)),
          status: stats.worst >= item.row.required ? 'ok' : 'FALHA',
        });
      }
      await page.evaluate(() => {
        document.querySelectorAll('[data-audit-id]').forEach((el) => el.removeAttribute('data-audit-id'));
        document.querySelectorAll('style').forEach((style) => { if (style.textContent.includes('[data-audit-id]')) style.remove(); });
      });
    }
    for (const row of rows) results.push({ theme, page: pageName, ...row });
  }
}
await browser.close();

mkdirSync(OUT, { recursive: true });
const failures = results.filter((row) => row.status === 'FALHA' && !row.disabled);
const byTheme = Object.fromEntries(THEMES.map((theme) => [theme, failures.filter((row) => row.theme === theme).length]));
const cell = (value) => String(value ?? '').replace(/\|/g, '/');
const table = (rows) => [
  '| tema | tela | tipo | elemento | seletor | cor | fundo | razão | exigido | status |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.theme} | ${r.page} | ${r.kind} | ${cell(r.element)} | \`${cell(r.selector)}\` | ${r.color} | ${r.background} | ${r.ratio} | ${r.required} | ${r.status} |`),
].join('\n');

writeFileSync(join(OUT, `${TAG}.json`), JSON.stringify(results, null, 1));
writeFileSync(join(OUT, `${TAG}.md`), [
  `# Auditoria de contraste (${TAG})`,
  '',
  `${results.length} medições em ${THEMES.length} temas × ${PAGES.length} telas, a ${WIDTH}px. Desabilitados não contam.`,
  'Fundos com textura, gradiente ou imagem: o texto é escondido, a página é fotografada e a razão é o pior caso atrás',
  'das letras, desprezando o 1% de pixels mais extremos (antisserrilhado e grãos isolados); o menor pixel fica no JSON.',
  '',
  '## Falhas por tema',
  '',
  '| tema | falhas |',
  '|---|---|',
  ...THEMES.map((theme) => `| ${theme} | ${byTheme[theme]} |`),
  '',
  '## Falhas',
  '',
  failures.length ? table(failures) : 'Nenhuma.',
  '',
].join('\n'));
console.log(JSON.stringify(byTheme));
console.log(`${failures.length} falhas de ${results.length} medições → ${OUT}`);
