import { opaqueBounds } from './heightScale';

// Quanto da mancha um Pokémon grande ocupa, na dimensão que encosta primeiro.
const FILL = 0.72;
// Quanto do caminho até FILL um Pokémon menor anda (expoente da escala): 0 deixaria no tamanho original, 1 igualaria
// todos. Assim o pequeno cresce bem mais que o médio, e nenhum chega ao tamanho dos grandes.
const GROWTH = 0.6;
// Uma escala inteira (pixels quadrados) vale se ficar a até 12% da calculada.
const INTEGER_TOLERANCE = 0.12;

/**
 * Escala do sprite recortado (`box`: { w, h } dos pixels opacos) na mancha (`blob`: { w, h }). Os tamanhos não são
 * igualados: os grandes (que já ocupam FILL da mancha) encolhem para FILL, como antes; os menores crescem por
 * fit^GROWTH, preferindo um múltiplo inteiro próximo.
 */
export function spriteScale(box, blob) {
  const fit = Math.min((blob.w * FILL) / box.w, (blob.h * FILL) / box.h);
  if (fit <= 1) return fit;
  const scale = fit ** GROWTH;
  const integer = Math.round(scale);
  return integer >= 1 && integer <= fit && Math.abs(integer / scale - 1) <= INTEGER_TOLERANCE ? integer : scale;
}

// Caixa opaca de cada URL já medida (ou null, se o canvas não pôde ler os pixels). Vale para a sessão inteira: a
// grade é virtualizada e remonta os cards ao rolar.
const bounds = new Map();

export const cachedSpriteBounds = (src) => bounds.get(src);

/** Mede a caixa dos pixels com alfa > 0 de uma imagem já carregada (com crossOrigin) e guarda pela URL. */
export function measureSpriteBounds(image) {
  const src = image.currentSrc || image.src;
  if (bounds.has(src)) return bounds.get(src);
  let box = null;
  try {
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    box = opaqueBounds(context.getImageData(0, 0, width, height).data, width, height);
  } catch {
    box = null;
  }
  bounds.set(src, box);
  return box;
}
