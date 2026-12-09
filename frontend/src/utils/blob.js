import { BLOB_SHAPES } from '../data/blobShapes';
import SPRITE_COLORS from '../data/spriteColors.json';

/*
  Mancha de cada Pokémon: forma, giro, escala e cor, sempre as mesmas para o mesmo id (grade, lista, ficha, comparar).
  O hash é multiplicativo (Knuth), e a forma sai dos bits altos dele: com `id % 12`, ou mesmo `hash % 12`, cujos bits
  baixos se repetem a cada 8 ids, a grade mostraria diagonais.
  Formas alternativas (id > 10000) usam o próprio id. A cor vem de data/spriteColors.json (scripts/sprite-dominant-colors.mjs):
  "#rrggbb" ou ["#rrggbb", ajuste nos temas claros, ajuste nos escuros]; sem entrada, a cor do primeiro tipo.
*/
export const BLOB_COUNT = BLOB_SHAPES.length;

export const blobHash = (id) => Math.imul(id, 2654435761) >>> 0;
// Índice pelos bits altos (hashing de Fibonacci).
export const blobIndex = (id) => Math.floor((blobHash(id) / 2 ** 32) * BLOB_COUNT);
// Segunda mistura para giro e escala, independentes da forma.
const mixHash = (hash) => Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d) >>> 0;

const cache = new Map();

// Forma, giro e escala a partir do número que identifica a mancha.
function shapeOf(id) {
  const hash = mixHash(blobHash(id));
  const rotate = ((hash >>> 8) % 25) - 12; // −12° a +12°
  const scale = 0.94 + ((hash >>> 20) % 11) / 100; // 0,94 a 1,04
  return { clipPath: `url(#blob-${blobIndex(id)})`, transform: `rotate(${rotate}deg) scale(${scale})` };
}

/** Estilo da mancha do Pokémon `id` (o tipo só entra como cor reserva). */
export function blobStyle(id, type = 'normal') {
  const key = `${id}|${type}`;
  let style = cache.get(key);
  if (!style) {
    const entry = SPRITE_COLORS[id];
    const [color, shiftLight = 0, shiftDark = 0] = Array.isArray(entry) ? entry : [entry];
    style = {
      ...shapeOf(id),
      '--blob-dom': color ?? `var(--type-${type})`,
      ...(shiftLight && { '--blob-shift-l': shiftLight }),
      ...(shiftDark && { '--blob-shift-d': shiftDark }),
    };
    cache.set(key, style);
  }
  return style;
}

// FNV-1a de 32 bits: transforma o slug em um número para escolher a forma.
function stringHash(text) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  return hash >>> 0;
}

/** Mancha de quem não tem id da Pokédex (treinadores): forma pelo `slug`, cor dada por quem chama. */
export function blobStyleForSlug(slug, color) {
  const key = `slug|${slug}|${color}`;
  let style = cache.get(key);
  if (!style) {
    style = { ...shapeOf(stringHash(slug)), '--blob-dom': color };
    cache.set(key, style);
  }
  return style;
}
