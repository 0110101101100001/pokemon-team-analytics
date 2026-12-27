// Logos do header por tema, a partir das artes em design/logos-2026 (não vão para o deploy):
//   logo-<arquivo>.png           3120 × 771, logo completa com margem transparente (o slogan embaixo fica fora do recorte)
//   logo-reduzida-<arquivo>.png  1131 × 216, emblema + "Smearglepedia" (celular)
// Todas as artes de um tipo dividem a mesma tela, então todas são recortadas no mesmo retângulo (a união das áreas
// opacas de todos os temas): a caixa do header é a mesma em qualquer tema e nada pula ao trocar.
// Gera em public/ logo-<arquivo>.png (1x e @2x), logo-reduzida-<arquivo>.png e as WebP de cada uma (o formato que o
// site usa; os PNG ficam como referência para os testes).
// Uso: npm run build:logos (na pasta frontend), ou só alguns temas, pelo nome do arquivo:
//   npm run build:logos -- aggron ninetalesshiny
// O Darkrai Shiny é "darkraishiny"; o Ninetales Shiny, "ninetalesshiny".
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
    // O slogan "guia de campo competitivo" (linhas 620–678 das artes) saiu do header: tudo da linha `eraseFrom` para
    // baixo é apagado antes do recorte, e o topo sobe o mesmo tanto que o slogan liberava, para o nome ficar centrado
    // na mesma caixa.
    eraseFrom: 600,
    crop: { left: 62, top: 29, width: 3035, height: 589 },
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

// Artes desenhadas já sem o slogan e que usam a área dele (a cauda do Nickit desce até a linha 617): não são apagadas.
const NO_SLOGAN = new Set(['nickit']);

const themes = readdirSync(SOURCE)
  .map((file) => file.match(/^logo-([a-z-]+)\.png$/)?.[1])
  .filter((name) => name && !name.startsWith('reduzida-') && (!ONLY.length || ONLY.includes(name)))
  .sort();
const missing = ONLY.filter((name) => !themes.includes(name));
if (missing.length) throw new Error(`Sem arte em design/logos-2026 para: ${missing.join(', ')}`);

const WEBP = { quality: 90, alphaQuality: 100, effort: 6 };

/** Retângulo das áreas opacas (alfa > 8) da arte. */
async function opaqueBox(source) {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] <= 8) continue;
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
  }
  return { left, top, right, bottom };
}

/*
  Recorte de uma arte: o comum do tipo, ou, se a arte passar dele (a folha no alto do Trevenant), um maior na mesma
  proporção, centrado no comum e completado com transparência. A caixa no header não muda; só essa logo fica menor.
*/
function cropFor(box, crop) {
  const right = crop.left + crop.width;
  const bottom = crop.top + crop.height;
  const scale = Math.max(
    1,
    (Math.max(right, box.right + 1) - Math.min(crop.left, box.left)) / crop.width,
    (Math.max(bottom, box.bottom + 1) - Math.min(crop.top, box.top)) / crop.height,
  );
  if (scale === 1) return { region: crop, pad: null };
  const width = Math.ceil(crop.width * scale);
  const height = Math.ceil(crop.height * scale);
  // Cresce na direção em que a arte passou e centra no outro eixo.
  const left = box.left < crop.left ? Math.min(box.left, right - width) : Math.round(crop.left - (width - crop.width) / 2);
  const top = box.top < crop.top ? Math.min(box.top, bottom - height) : Math.round(crop.top - (height - crop.height) / 2);
  return { region: { left, top, width, height }, pad: true };
}

/** A arte com as linhas de `eraseFrom` para baixo transparentes (sem `eraseFrom`, o próprio arquivo). */
async function erasedArt(source, eraseFrom) {
  if (eraseFrom == null) return source;
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  data.fill(0, eraseFrom * info.width * 4);
  return sharp(data, { raw: info }).png().toBuffer();
}

async function croppedArt(file, canvas, crop, eraseFrom) {
  const source = await erasedArt(file, eraseFrom);
  const { region, pad } = cropFor(await opaqueBox(source), crop);
  if (!pad) return sharp(source).extract(region);
  const extend = {
    left: Math.max(0, -region.left),
    top: Math.max(0, -region.top),
    right: Math.max(0, region.left + region.width - canvas.width),
    bottom: Math.max(0, region.top + region.height - canvas.height),
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  };
  const padded = await sharp(source).extend(extend).png().toBuffer();
  return sharp(padded).extract({ left: region.left + extend.left, top: region.top + extend.top, width: region.width, height: region.height });
}

for (const theme of themes) {
  for (const { prefix, canvas, crop, eraseFrom, outputs } of KINDS) {
    const source = `${SOURCE}/${prefix}${theme}.png`;
    const { width, height, hasAlpha } = await sharp(source).metadata();
    if (width !== canvas.width || height !== canvas.height || !hasAlpha) {
      throw new Error(`${source}: esperado ${canvas.width} × ${canvas.height} com canal alfa, veio ${width} × ${height}${hasAlpha ? '' : ' sem alfa'}`);
    }
    for (const size of outputs) {
      const target = `${ROOT}public/${prefix}${theme}${size.suffix}.png`;
      const info = await (await croppedArt(source, canvas, crop, NO_SLOGAN.has(theme) ? null : eraseFrom))
        .resize(size.width, size.height, { fit: 'fill', kernel: 'lanczos3' })
        // RGBA de verdade (sem paleta): a borda suave do pincel precisa do alfa inteiro.
        .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
        .toFile(target);
      const webp = await sharp(target).webp(WEBP).toFile(target.replace(/\.png$/, '.webp'));
      console.log(`${target.slice(ROOT.length)}: ${info.width} × ${info.height}, ${(info.size / 1024).toFixed(1)} KB (WebP ${(webp.size / 1024).toFixed(1)} KB)`);
    }
  }
}
