// Logos do header por tema, a partir das artes em design/logos-2026 (não vão para o deploy):
//   logo-<arquivo>.png           3120 × 771, logo completa com margem transparente
//   logo-reduzida-<arquivo>.png  1131 × 216, emblema + "Smearglepedia" (celular)
// Todas as artes de um tipo dividem a mesma tela, então todas são recortadas no mesmo retângulo (a união das áreas
// opacas de todos os temas): a caixa do header é a mesma em qualquer tema e nada pula ao trocar.
// Gera em public/ logo-<arquivo>.png (1x e @2x), logo-reduzida-<arquivo>.png e as WebP de cada uma (o formato que o
// site usa; os PNG ficam como referência para os testes).
// Uso: npm run build:logos (na pasta frontend), ou só alguns temas, pelo nome do arquivo:
//   npm run build:logos -- aggron ninetalesshiny
// O Darkrai Shiny é "darkraishiny"; o Ninetales Shiny, "ninetalesshiny"; Ventos e Ondas, "ventos-ondas".
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = `${ROOT}design/logos-2026`;
const ONLY = process.argv.slice(2);

// Tela de cada arte, retângulo de recorte (medido pelo canal alfa de todas as artes) e arquivos gerados.
// Os tamanhos de saída seguem LOGO_SIZE e REDUCED_LOGO_SIZE de src/theme/themes.js.
const KINDS = [
  {
    prefix: 'logo-',
    canvas: { width: 3120, height: 771 },
    crop: { left: 62, top: 90, width: 3035, height: 589 },
    outputs: [
      { suffix: '', width: 495, height: 96 },
      { suffix: '@2x', width: 990, height: 192 },
    ],
  },
  {
    prefix: 'logo-reduzida-',
    canvas: { width: 1131, height: 216 },
    crop: { left: 9, top: 25, width: 1092, height: 174 },
    // Arquivo no tamanho do recorte (≈ 3x do exibido no celular): sem ampliar a arte.
    outputs: [{ suffix: '', width: 1092, height: 174 }],
  },
];

const themes = readdirSync(SOURCE)
  .map((file) => file.match(/^logo-([a-z-]+)\.png$/)?.[1])
  .filter((name) => name && !name.startsWith('reduzida-') && (!ONLY.length || ONLY.includes(name)))
  .sort();
const missing = ONLY.filter((name) => !themes.includes(name));
if (missing.length) throw new Error(`Sem arte em design/logos-2026 para: ${missing.join(', ')}`);

const WEBP = { quality: 90, alphaQuality: 100, effort: 6 };

for (const theme of themes) {
  for (const { prefix, canvas, crop, outputs } of KINDS) {
    const source = `${SOURCE}/${prefix}${theme}.png`;
    const { width, height, hasAlpha } = await sharp(source).metadata();
    if (width !== canvas.width || height !== canvas.height || !hasAlpha) {
      throw new Error(`${source}: esperado ${canvas.width} × ${canvas.height} com canal alfa, veio ${width} × ${height}${hasAlpha ? '' : ' sem alfa'}`);
    }
    for (const size of outputs) {
      const target = `${ROOT}public/${prefix}${theme}${size.suffix}.png`;
      const info = await sharp(source)
        .extract(crop)
        .resize(size.width, size.height, { fit: 'fill', kernel: 'lanczos3' })
        // RGBA de verdade (sem paleta): a borda suave do pincel precisa do alfa inteiro.
        .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
        .toFile(target);
      const webp = await sharp(target).webp(WEBP).toFile(target.replace(/\.png$/, '.webp'));
      console.log(`${target.slice(ROOT.length)}: ${info.width} × ${info.height}, ${(info.size / 1024).toFixed(1)} KB (WebP ${(webp.size / 1024).toFixed(1)} KB)`);
    }
  }
}
