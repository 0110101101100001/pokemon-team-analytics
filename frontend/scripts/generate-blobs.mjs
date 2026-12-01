// Gera frontend/src/data/blobShapes.js: as manchas de tinta atrás dos sprites (clipPath em objectBoundingBox, 0–1).
// Uso (em frontend/): node scripts/generate-blobs.mjs [semente]. A prévia das formas fica em docs/blobs.png.
//
// Cada mancha é uma poça de contorno irregular (ruído em várias frequências, com um ou dois lóbulos onde a tinta
// escorreu mais) e algumas gotas soltas perto da borda, do lado em que a tinta respingou.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const COUNT = 12;
const POINTS = 30;
const seed = Number(process.argv[2] ?? 1207);

function random(state) {
  let value = state >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value) => Number(value.toFixed(3));

// Curva fechada suave pelos pontos (Catmull-Rom convertida em Béziers cúbicas).
function closedPath(points) {
  const n = points.length;
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
  }
  return `${d}Z`;
}

function drop(cx, cy, r, rand) {
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 6) * Math.PI * 2;
    const radius = r * (0.82 + rand() * 0.3);
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * (0.85 + rand() * 0.2)];
  });
  return closedPath(points);
}

function blob(rand) {
  const harmonics = [2, 3, 4, 5, 7, 9, 13].map((k) => ({
    k,
    amp: (k <= 3 ? 0.075 : k <= 5 ? 0.035 : k <= 9 ? 0.016 : 0.008) * (0.4 + rand()),
    phase: rand() * Math.PI * 2,
  }));
  // Lóbulos: a tinta que escorreu para um lado (um sempre, às vezes dois).
  const lobes = Array.from({ length: rand() < 0.55 ? 2 : 1 }, () => ({
    at: rand() * Math.PI * 2,
    width: 0.18 + rand() * 0.22,
    amp: 0.06 + rand() * 0.07,
  }));
  const radiusAt = (angle) => {
    let r = 1;
    for (const { k, amp, phase } of harmonics) r += amp * Math.sin(k * angle + phase);
    for (const lobe of lobes) {
      const delta = Math.atan2(Math.sin(angle - lobe.at), Math.cos(angle - lobe.at));
      r += lobe.amp * Math.exp(-((delta / lobe.width) ** 2));
    }
    return r;
  };

  const raw = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * Math.PI * 2;
    return [Math.cos(angle) * radiusAt(angle), Math.sin(angle) * radiusAt(angle), angle];
  });
  // A poça ocupa de 6% a 90% da caixa; as gotas ficam na faixa que sobra.
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = 0.84 / Math.max(maxX - minX, maxY - minY);
  const offsetX = 0.5 - ((minX + maxX) / 2) * scale;
  const offsetY = 0.48 - ((minY + maxY) / 2) * scale;
  const body = raw.map(([x, y]) => [x * scale + offsetX, y * scale + offsetY]);

  // Gotas do lado do lóbulo principal, um pouco além da borda.
  const paths = [closedPath(body)];
  const side = lobes[0].at + Math.PI * (rand() < 0.5 ? 0 : 0.35);
  const drops = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < drops; i += 1) {
    const angle = side + (rand() - 0.5) * 1.1;
    const edge = radiusAt(angle) * scale;
    const gap = 0.035 + rand() * 0.06;
    const r = 0.011 + rand() * (i === 0 ? 0.026 : 0.012);
    const cx = offsetX + Math.cos(angle) * (edge + gap + r);
    const cy = offsetY + Math.sin(angle) * (edge + gap + r);
    if (cx - r < 0.01 || cx + r > 0.99 || cy - r < 0.01 || cy + r > 0.99) continue;
    paths.push(drop(cx, cy, r, rand));
  }
  return paths.join('');
}

const rand = random(seed);
const shapes = Array.from({ length: COUNT }, () => blob(rand));

const target = fileURLToPath(new URL('../src/data/blobShapes.js', import.meta.url));
writeFileSync(target, `// Gerado por scripts/generate-blobs.mjs (semente ${seed}). Paths em 0–1 para clipPathUnits="objectBoundingBox".
// Cada string é a poça e as gotas soltas dela. Para trocar uma forma por uma desenhada à mão, substitua a string; a
// quantidade pode mudar (o índice usa o tamanho).
export const BLOB_SHAPES = [
${shapes.map((d) => `  '${d}',`).join('\n')}
];
`);
console.log(`${COUNT} manchas em ${target}`);
