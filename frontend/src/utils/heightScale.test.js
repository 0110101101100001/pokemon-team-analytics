import { describe, expect, it } from 'vitest';
import { HUMAN_MIN_PX, HUMAN_REFERENCE_M, computeScale, opaqueBounds, pokemonMeters, scaleBar } from './heightScale';

const box = (w, h) => ({ x: 0, y: 0, w, h, width: w, height: h });
const PLATE = { width: 1000, height: 240 };

describe('escala da ficha', () => {
  it('bípede de 1,0 m com arte 100 × 200: a altura do desenho é a oficial', () => {
    const scale = computeScale({ measureM: 1, bounds: box(100, 200), lengthMeasured: false, plate: PLATE });
    // O humano (1,7 m) é o mais alto: ele define a escala pela altura do quadro.
    expect(scale.pxPerM).toBeCloseTo(240 / (HUMAN_REFERENCE_M * 1.08));
    expect(scale.pokemon.heightM).toBeCloseTo(1);
    expect(scale.pokemon.widthM).toBeCloseTo(0.5);
    expect(scale.pokemon.height).toBeCloseTo(scale.pxPerM);
    expect(scale.human.height).toBeCloseTo(HUMAN_REFERENCE_M * scale.pxPerM);
  });

  it('quadrúpede com arte 300 × 230 e 2,0 m: a maior dimensão (largura) mede 2,0 m', () => {
    const { widthM, heightM } = pokemonMeters(2, box(300, 230), true);
    expect(widthM).toBeCloseTo(2);
    expect(heightM).toBeCloseTo(2 * (230 / 300));
    // Sem a regra de comprimento, a altura seria os 2,0 m e a largura passaria disso.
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

  it('Pokémon gigante: a escala diminui, mas o humano não fica abaixo do mínimo', () => {
    const scale = computeScale({ measureM: 100, bounds: box(400, 100), lengthMeasured: false, plate: { width: 440, height: 280 } });
    expect(scale.human.height).toBeCloseTo(HUMAN_MIN_PX);
  });

  it('a barra de escala vem da mesma escala das figuras', () => {
    expect(scaleBar(80)).toEqual({ meters: 1, px: 80 });
    expect(scaleBar(10)).toEqual({ meters: 10, px: 100 });
    expect(scaleBar(400).meters).toBe(0.2);
  });
});
