import { describe, expect, it } from 'vitest';
import {
  BAR_MAX_PX, BAR_MIN_PX, BAR_STEPS_M, HUMAN_REFERENCE_M, HUMANS, TINY_PX, computeScale, humanFor, opaqueBounds, pokemonMeters, scaleBar,
} from './heightScale';

const box = (w, h) => ({ x: 0, y: 0, w, h, width: 475, height: 475 });

// Caixa opaca aproximada da arte oficial de cada um (475 × 475) e a regra de formato (comprimento) da espécie.
const CASES = [
  { name: 'Eternatus Eternamax', measureM: 100, bounds: box(470, 330), lengthMeasured: false },
  { name: 'Snorlax Gigantamax', measureM: 35, bounds: box(440, 470), lengthMeasured: false },
  { name: 'Wailord', measureM: 14.5, bounds: box(470, 250), lengthMeasured: false },
  { name: 'Mega Rayquaza', measureM: 10.8, bounds: box(460, 430), lengthMeasured: true },
  { name: 'Onix', measureM: 8.8, bounds: box(380, 460), lengthMeasured: true },
  { name: 'Venusaur', measureM: 2, bounds: box(470, 380), lengthMeasured: true },
  { name: 'Pikachu', measureM: 0.4, bounds: box(410, 400), lengthMeasured: true },
  { name: 'Diglett', measureM: 0.2, bounds: box(260, 330), lengthMeasured: false },
  { name: 'Joltik', measureM: 0.1, bounds: box(360, 300), lengthMeasured: false },
];
// O quadro na ficha do desktop e no celular.
const PLATES = [{ width: 440, height: 320 }, { width: 300, height: 300 }];

const inside = (figure, plate) => figure.x >= 0 && figure.x + figure.width <= plate.width + 1e-6
  && figure.y >= 0 && figure.y + figure.height <= plate.height + 1e-6;

describe('escala da ficha', () => {
  for (const plate of PLATES) {
    for (const { name, ...input } of CASES) {
      it(`${name} em ${plate.width} × ${plate.height}: cabe, não sobrepõe e a barra bate com o desenho`, () => {
        const scale = computeScale({ ...input, plate });
        const { human, pokemon, bar, pxPerM, lens } = scale;

        expect(inside(human, plate)).toBe(true);
        expect(inside(pokemon, plate)).toBe(true);
        // Humano à esquerda, Pokémon à direita, com folga entre os dois e o mesmo chão.
        expect(human.x + human.width + 16).toBeLessThanOrEqual(pokemon.x + 1e-6);
        expect(human.y + human.height).toBeCloseTo(plate.height);
        expect(pokemon.y + pokemon.height).toBeCloseTo(plate.height);

        // Uma escala só para as duas figuras e a barra.
        expect(human.height).toBeCloseTo(HUMAN_REFERENCE_M * pxPerM);
        expect(pokemon.height).toBeCloseTo(pokemon.heightM * pxPerM);
        expect(bar.px).toBeCloseTo(bar.meters * pxPerM);
        expect(BAR_STEPS_M).toContain(bar.meters);
        expect(bar.px).toBeGreaterThanOrEqual(BAR_MIN_PX);
        expect(bar.px).toBeLessThanOrEqual(BAR_MAX_PX);

        // A lupa aparece só quando uma figura fica abaixo de TINY_PX, dentro do quadro e acima das figuras.
        const tiny = Math.min(human.height, pokemon.height) < TINY_PX;
        expect(Boolean(lens)).toBe(tiny);
        if (lens) {
          expect(lens.x).toBeGreaterThanOrEqual(0);
          expect(lens.x + lens.size).toBeLessThanOrEqual(plate.width);
          const lensBottom = lens.from.y;
          expect(human.y).toBeGreaterThanOrEqual(lensBottom);
          expect(pokemon.y).toBeGreaterThanOrEqual(lensBottom);
          expect(lens.figure.height).toBeLessThanOrEqual(40 + 1e-6);
          expect(lens.figure.width).toBeLessThanOrEqual(lens.size);
        }
      });
    }
  }

  it('Eternatus Eternamax: o humano vira um traço com lupa, e o Pokémon ocupa o quadro', () => {
    const scale = computeScale({ ...CASES[0], plate: PLATES[0] });
    expect(scale.lens.target).toBe('human');
    expect(scale.human.tiny).toBe(true);
    expect(scale.pokemon.width).toBeGreaterThan(300);
  });

  it('Joltik e Pikachu ao lado do humano ficam sem lupa quando passam de 14 px', () => {
    const joltik = computeScale({ ...CASES.at(-1), plate: PLATES[0] });
    expect(joltik.pokemon.height).toBeGreaterThanOrEqual(TINY_PX);
    expect(joltik.lens).toBeNull();
  });

  it('Pokémon minúsculo num quadro baixo ganha a lupa', () => {
    const scale = computeScale({ measureM: 0.1, bounds: box(300, 300), lengthMeasured: false, plate: { width: 300, height: 120 } });
    expect(scale.lens.target).toBe('pokemon');
  });

  it('quadrúpede com arte 300 × 230 e 2,0 m: a maior dimensão (largura) mede 2,0 m', () => {
    const { widthM, heightM } = pokemonMeters(2, box(300, 230), true);
    expect(widthM).toBeCloseTo(2);
    expect(heightM).toBeCloseTo(2 * (230 / 300));
    expect(pokemonMeters(2, box(300, 230), false).widthM).toBeCloseTo(2 * (300 / 230));
  });

  it('arte com margem transparente: a medida usa só a caixa dos pixels opacos', () => {
    const width = 10;
    const height = 8;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 2; y <= 5; y += 1) for (let x = 3; x <= 8; x += 1) data[(y * width + x) * 4 + 3] = 255;
    const bounds = opaqueBounds(data, width, height);
    expect(bounds).toEqual({ x: 3, y: 2, w: 6, h: 4, width, height });
    expect(pokemonMeters(1.2, bounds, false)).toEqual({ heightM: 1.2, widthM: 1.2 * (6 / 4) });
    expect(opaqueBounds(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });

  it('a barra usa um valor redondo com largura entre 60 e 140 px', () => {
    expect(scaleBar(80)).toEqual({ meters: 1, px: 80 });
    expect(scaleBar(10)).toEqual({ meters: 10, px: 100 });
    expect(scaleBar(2.2).meters).toBe(50);
    expect(scaleBar(400).meters).toBe(0.2);
  });
});

describe('silhueta pelo sexo do perfil', () => {
  it('feminino usa a Leaf, com a altura e a proporção dela; o resto cai no Red', () => {
    expect(humanFor('female')).toBe(HUMANS.female);
    expect(humanFor(null)).toBe(HUMANS.male);
    const { human, pxPerM } = computeScale({ ...CASES[0], plate: PLATES[0], human: HUMANS.female });
    expect(human.height).toBeCloseTo(HUMANS.female.heightM * pxPerM);
    expect(human.width / human.height).toBeCloseTo(976 / 2285);
  });
});
