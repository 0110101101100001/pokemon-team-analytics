import { opaqueBounds } from './heightScale';

/**
 * Múltiplo do tamanho natural para o conteúdo (`content`: { w, h }) caber em uma caixa de `fit` px: o maior inteiro
 * que cabe (até `maxScale`); se nem 1× cabe, divide por um inteiro (½, ⅓). Assim os pixels ficam sempre quadrados.
 */
export function integerScale(content, fit, maxScale = 4) {
  const side = Math.max(content.w, content.h);
  if (side <= 0) return 1;
  if (side > fit) return 1 / Math.ceil(side / fit);
  return Math.max(1, Math.min(maxScale, Math.floor(fit / side)));
}

// Quanto da mancha o sprite ocupa, na dimensão que encosta primeiro.
const FILL = 0.72;
// Uma escala inteira (pixels quadrados) vale se ficar a até 12% abaixo da calculada.
const INTEGER_TOLERANCE = 0.12;

/**
 * Escala do sprite recortado (`box`: { w, h } dos pixels opacos) na mancha (`blob`: { w, h }): todos ficam grandes,
 * ocupando FILL da mancha, venha o sprite com muita ou pouca margem (o Rattata de Alola vem bem menor que o Rattata).
 * Os que crescem preferem um múltiplo inteiro logo abaixo, para os pixels ficarem iguais.
 */
export function spriteScale(box, blob) {
  const fit = Math.min((blob.w * FILL) / box.w, (blob.h * FILL) / box.h);
  if (fit <= 1) return fit;
  const integer = Math.floor(fit);
  return fit - integer <= fit * INTEGER_TOLERANCE ? integer : fit;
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

// Downloads antecipados em andamento, com teto: rolando rápido, as linhas adiante mudam antes de os anteriores
// terminarem, e o que passar do teto é baixado quando o card montar.
const prefetching = new Set();
const PREFETCH_LIMIT = 24;

/**
 * Baixa e mede um sprite antes de o card montar (a grade chama para as linhas logo abaixo da tela): quando o card
 * chega, a imagem já está no cache e a caixa medida, e o sprite aparece sem esperar. Mesmo crossOrigin do card, para
 * reaproveitar a resposta.
 */
export function prefetchSprite(src) {
  if (!src || bounds.has(src) || prefetching.has(src) || prefetching.size >= PREFETCH_LIMIT) return;
  prefetching.add(src);
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.onload = () => {
    prefetching.delete(src);
    measureSpriteBounds(image);
  };
  image.onerror = () => prefetching.delete(src);
  image.src = src;
}
