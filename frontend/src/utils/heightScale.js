/*
  Escala da ficha (Medidas & Escala): o Pokémon ao lado de uma silhueta humana, os dois na mesma escala de pixels por
  metro. Funções puras: o componente (HeightScale.jsx) só mede o espaço e a arte e desenha o que sai daqui.
*/

// Referência ilustrativa, não é altura de personagem oficial.
export const HUMAN_REFERENCE_M = 1.7;

// Proporção largura/altura da silhueta humana (public/human-silhouette.png, recortada sem margem: 718 × 1546).
export const HUMAN_ASPECT = 718 / 1546;

// Folga acima da figura mais alta e espaço horizontal entre as figuras e nas bordas, em px.
const HEADROOM = 1.08;
const GAP_PX = 24;
const SIDE_PX = 24;
// O humano nunca fica menor que isso, mesmo ao lado de um Pokémon gigante.
export const HUMAN_MIN_PX = 24;

// Barras de escala possíveis, em metros; vale a maior que cabe em até BAR_MAX_PX.
const BAR_STEPS_M = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
const BAR_MAX_PX = 110;

/**
 * Caixa dos pixels com alfa > 0 de uma imagem RGBA (`data` do getImageData). Null se a imagem for toda transparente.
 */
export function opaqueBounds(data, width, height) {
  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (right < 0) return null;
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1, width, height };
}

/**
 * Tamanho real do Pokémon em metros, a partir da caixa opaca da arte. Em geral a medida oficial é a altura; quando
 * `lengthMeasured` (quadrúpedes e serpentiformes, ver isLengthMeasured), ela é a maior dimensão do corpo.
 */
export function pokemonMeters(measureM, bounds, lengthMeasured) {
  const reference = lengthMeasured ? Math.max(bounds.w, bounds.h) : bounds.h;
  const metersPerPx = measureM / reference;
  return { widthM: bounds.w * metersPerPx, heightM: bounds.h * metersPerPx };
}

/** Maior barra de escala (em metros) que cabe em BAR_MAX_PX com `pxPerM`. */
export function scaleBar(pxPerM) {
  const meters = [...BAR_STEPS_M].reverse().find((step) => step * pxPerM <= BAR_MAX_PX) ?? BAR_STEPS_M[0];
  return { meters, px: meters * pxPerM };
}

/**
 * Pixels por metro e tamanhos de desenho para caber no quadro `plate` ({ width, height } em px).
 * A escala é a maior em que humano e Pokémon cabem lado a lado e em altura; para um Pokémon muito pequeno os dois
 * continuam inteiros no quadro (o Pokémon fica pequeno, mas o humano nunca é cortado). Só o piso do humano
 * (HUMAN_MIN_PX) pode deixar um Pokémon gigante passar da borda.
 */
export function computeScale({ measureM, bounds, lengthMeasured, plate }) {
  const pokemon = pokemonMeters(measureM, bounds, lengthMeasured);
  const humanWidthM = HUMAN_REFERENCE_M * HUMAN_ASPECT;
  const byHeight = plate.height / (Math.max(HUMAN_REFERENCE_M, pokemon.heightM) * HEADROOM);
  const byWidth = (plate.width - GAP_PX - SIDE_PX) / (humanWidthM + pokemon.widthM);
  const pxPerM = Math.max(Math.min(byHeight, byWidth), HUMAN_MIN_PX / HUMAN_REFERENCE_M);
  return {
    pxPerM,
    human: { width: humanWidthM * pxPerM, height: HUMAN_REFERENCE_M * pxPerM },
    pokemon: { width: pokemon.widthM * pxPerM, height: pokemon.heightM * pxPerM, ...pokemon },
    bar: scaleBar(pxPerM),
  };
}
