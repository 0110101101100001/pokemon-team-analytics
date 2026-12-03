import { describe, expect, it } from 'vitest';
import { integerScale } from './spriteFit';

const square = (side) => ({ w: side, h: side });

describe('integerScale', () => {
  it('usa o maior múltiplo inteiro que cabe na caixa', () => {
    expect(integerScale(square(40), 96)).toBe(2);
    expect(integerScale(square(30), 96)).toBe(3);
    expect(integerScale(square(48), 96)).toBe(2);
    expect(integerScale(square(49), 96)).toBe(1);
  });

  it('respeita o teto de ampliação', () => {
    expect(integerScale(square(10), 96)).toBe(4);
    expect(integerScale(square(10), 96, 2)).toBe(2);
  });

  it('o que não cabe em 1× é dividido por um inteiro', () => {
    expect(integerScale(square(96), 48)).toBe(1 / 2);
    expect(integerScale(square(96), 40)).toBe(1 / 3);
  });

  it('nunca passa da caixa e nunca usa fração que não seja 1/n', () => {
    for (let w = 4; w <= 140; w += 3) {
      for (let h = 4; h <= 140; h += 5) {
        const scale = integerScale({ w, h }, 96);
        expect(Math.max(w, h) * scale).toBeLessThanOrEqual(96);
        expect(Number.isInteger(scale) || Number.isInteger(1 / scale)).toBe(true);
      }
    }
  });
});
