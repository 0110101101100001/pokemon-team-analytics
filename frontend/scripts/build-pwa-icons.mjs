// Ícones do app instalado (PWA), a partir da marca do favicon (public/favicon.svg): o pincel do Smeargle sobre papel.
//   pwa-192.png e pwa-512.png    o favicon como está, cantos arredondados (Android, Chrome no computador)
//   pwa-maskable-512.png         papel até a borda e a marca menor, dentro da zona segura de 80% (o Android recorta
//                                o ícone em círculo, gota ou quadrado)
//   apple-touch-icon.png         180 × 180, papel até a borda (o iOS arredonda os cantos sozinho)
// Uso: npm run build:icons (na pasta frontend). Os PNG vão para o git; o deploy não roda este script.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const favicon = readFileSync(`${PUBLIC}favicon.svg`, 'utf8');

const paper = favicon.match(/<rect[^>]*fill="(#[0-9a-fA-F]{6})"/)?.[1];
const mark = favicon.match(/<g[\s\S]*<\/g>/)?.[0];
if (!paper || !mark) throw new Error('build-pwa-icons: favicon.svg mudou; o papel (<rect>) ou a marca (<g>) não foram achados');

// Papel quadrado até a borda e a marca reduzida em torno do centro (32, 32) da caixa de 64.
const fullBleed = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${paper}"/>
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">${mark}</g>
</svg>`;

const ICONS = [
  { file: 'pwa-192.png', size: 192, svg: favicon },
  { file: 'pwa-512.png', size: 512, svg: favicon },
  { file: 'pwa-maskable-512.png', size: 512, svg: fullBleed(0.62) },
  { file: 'apple-touch-icon.png', size: 180, svg: fullBleed(0.8) },
];

for (const { file, size, svg } of ICONS) {
  await sharp(Buffer.from(svg), { density: (72 * size) / 64 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`${PUBLIC}${file}`);
  console.log(`${file} ${size}×${size}`);
}
