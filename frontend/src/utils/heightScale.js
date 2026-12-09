/*
  Escala da ficha (Altura e peso): o Pokémon ao lado de uma silhueta humana, os dois na mesma escala de pixels por
  metro. Funções puras: o componente (HeightScale.jsx) só mede o espaço e a arte e desenha o que sai daqui.
*/

// A caixa de recorte (a mesma forma que opaqueBounds dá para a arte do Pokémon) que pega a imagem inteira.
const wholeImage = (width, height) => ({ x: 0, y: 0, w: width, h: height, width, height });

// Silhuetas de referência, pelo sexo do perfil: as alturas são ilustrativas, não as das personagens. As imagens já
// vêm recortadas sem margem, então o recorte é a imagem inteira (tamanho em px).
export const HUMANS = {
  male: { name: 'Red', url: '/human-silhouette.png', heightM: 1.7, crop: wholeImage(718, 1546) },
  female: { name: 'Leaf', url: '/leaf-silhouette.png', heightM: 1.6, crop: wholeImage(976, 2285) },
};
/**
 * A silhueta do perfil: a do sexo, com a altura de quem usa (`heightCm`, se houver) no lugar da de referência. `own`
 * diz se a altura é a da pessoa (a legenda diz "Você").
 */
export function humanFor(gender, heightCm = null) {
  const reference = HUMANS[gender] ?? HUMANS.male;
  return heightCm ? { ...reference, heightM: heightCm / 100, own: true } : reference;
}

// Margem interna do quadro e espaço mínimo entre as duas figuras, em px. A linha de chão é a borda de baixo.
const PAD_PX = 16;
const GAP_PX = 16;
// Abaixo disso uma figura ganha a lupa; abaixo de MARKER_PX ela vira só um traço no chão.
export const TINY_PX = 14;
export const MARKER_PX = 4;
// Lupa: quadrado no canto de cima, a figura ampliada a LENS_FIGURE_PX de altura e o rótulo embaixo.
export const LENS_PX = 64;
const LENS_FIGURE_PX = 40;
const LENS_LABEL_PX = 16;
const LENS_MARGIN_PX = 8;

// Barras de escala possíveis, em metros; vale a maior com largura entre BAR_MIN_PX e BAR_MAX_PX.
export const BAR_STEPS_M = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
export const BAR_MIN_PX = 60;
export const BAR_MAX_PX = 140;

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

/**
 * Barra de escala com `pxPerM`: o maior valor "redondo" com largura entre BAR_MIN_PX e BAR_MAX_PX. Se nenhum cair na
 * faixa (escala extrema), o de largura mais perto dela.
 */
export function scaleBar(pxPerM) {
  const inRange = BAR_STEPS_M.filter((step) => step * pxPerM >= BAR_MIN_PX && step * pxPerM <= BAR_MAX_PX);
  const distance = (step) => Math.max(BAR_MIN_PX - step * pxPerM, step * pxPerM - BAR_MAX_PX, 0);
  const meters = inRange.at(-1) ?? [...BAR_STEPS_M].sort((a, b) => distance(a) - distance(b))[0];
  return { meters, px: meters * pxPerM };
}

/** Escala que faz humano e Pokémon caberem lado a lado (com o espaço entre eles) em `width` × `height`. */
function fitScale(humanM, pokemon, width, height) {
  const byHeight = height / Math.max(humanM.heightM, pokemon.heightM);
  const byWidth = (width - GAP_PX) / (humanM.widthM + pokemon.widthM);
  return Math.min(byHeight, byWidth);
}

/**
 * Desenho do quadro `plate` ({ width, height } em px), com a silhueta `human` (uma de HUMANS): pixels por metro, a posição de cada figura (x, y do canto de
 * cima, width, height), a lupa e a barra de escala. Uma escala só (`pxPerM`) para as figuras e a barra.
 * - A escala é a maior em que as duas figuras cabem inteiras, lado a lado, sem encostar (GAP_PX) e dentro da margem.
 *   Nada é cortado, por maior que seja a diferença (Eternatus Eternamax tem 59 humanos de altura).
 * - Figura com menos de TINY_PX de altura fica em escala real (ou vira um traço, abaixo de MARKER_PX) e ganha a lupa:
 *   a mesma figura ampliada em um canto de cima, com uma linha até ela. Com lupa, a faixa de cima fica livre para ela.
 */
export function computeScale({ measureM, bounds, lengthMeasured, plate, human: reference = HUMANS.male }) {
  const pokemonM = pokemonMeters(measureM, bounds, lengthMeasured);
  const humanM = { widthM: reference.heightM * (reference.crop.w / reference.crop.h), heightM: reference.heightM };
  const width = plate.width - PAD_PX * 2;
  let height = plate.height - PAD_PX;
  let pxPerM = fitScale(humanM, pokemonM, width, height);

  const smallest = Math.min(humanM.heightM, pokemonM.heightM) * pxPerM;
  const lensFor = smallest < TINY_PX ? (humanM.heightM < pokemonM.heightM ? 'human' : 'pokemon') : null;
  if (lensFor) {
    height = plate.height - (LENS_PX + LENS_LABEL_PX + LENS_MARGIN_PX * 2);
    pxPerM = fitScale(humanM, pokemonM, width, height);
  }

  const size = (meters) => ({ width: meters.widthM * pxPerM, height: meters.heightM * pxPerM });
  const human = size(humanM);
  const pokemon = { ...size(pokemonM), ...pokemonM };
  const startX = PAD_PX + (width - (human.width + GAP_PX + pokemon.width)) / 2;
  const place = (figure, x) => {
    const marker = figure.height < MARKER_PX;
    return { ...figure, x, y: plate.height - figure.height, tiny: figure.height < TINY_PX, marker };
  };
  const placedHuman = place(human, startX);
  const placedPokemon = place(pokemon, startX + human.width + GAP_PX);

  let lens = null;
  if (lensFor) {
    const target = lensFor === 'human' ? placedHuman : placedPokemon;
    // Ampliada a LENS_FIGURE_PX de altura; se ficar larga demais para a lupa, encolhe mantendo a proporção.
    const zoom = Math.min(LENS_FIGURE_PX / target.height, (LENS_PX - 8) / target.width);
    const x = lensFor === 'human' ? LENS_MARGIN_PX : plate.width - LENS_PX - LENS_MARGIN_PX;
    lens = {
      target: lensFor,
      x,
      y: LENS_MARGIN_PX,
      size: LENS_PX,
      figure: { width: target.width * zoom, height: target.height * zoom },
      // A linha sai do meio de baixo da lupa (acima do rótulo) e chega no topo da figura em escala real.
      from: { x: x + LENS_PX / 2, y: LENS_MARGIN_PX + LENS_PX + LENS_LABEL_PX },
      to: { x: target.x + target.width / 2, y: plate.height - Math.max(target.height, MARKER_PX + 2) },
    };
  }

  return { pxPerM, human: placedHuman, pokemon: placedPokemon, lens, bar: scaleBar(pxPerM) };
}
