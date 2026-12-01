import { describe, expect, it } from 'vitest';
import { spriteScale } from './spriteFit';

const BLOB = { w: 106, h: 96 };
const size = (side) => spriteScale({ w: side, h: side }, BLOB) * side;

describe('spriteScale', () => {
  it('amplia os pequenos, mais quanto menores', () => {
    expect(size(40)).toBeGreaterThan(40);
    expect(spriteScale({ w: 15, h: 15 }, BLOB)).toBeGreaterThan(spriteScale({ w: 40, h: 40 }, BLOB));
  });

  it('prefere um múltiplo inteiro quando fica perto', () => {
    // fit = 69.12 / 20 ≈ 3.46; 3.46^0.6 ≈ 2.1 → 2
    expect(spriteScale({ w: 20, h: 20 }, BLOB)).toBe(2);
  });

  it('os grandes continuam encolhendo para caber na mancha', () => {
    expect(spriteScale({ w: 96, h: 90 }, BLOB)).toBeCloseTo((96 * 0.72) / 90, 5);
  });

  it('não iguala os tamanhos: a ordem se mantém (o arredondamento para inteiro mexe em poucos pixels)', () => {
    const sides = [10, 20, 30, 40, 50, 60, 69];
    const sizes = sides.map(size);
    sizes.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(sizes[i] * 0.95));
    expect(sizes[0]).toBeLessThan(sizes[sizes.length - 1]);
  });

  it('nunca passa da mancha', () => {
    for (let w = 4; w <= 96; w += 3) {
      for (let h = 4; h <= 96; h += 5) {
        const scale = spriteScale({ w, h }, BLOB);
        expect(w * scale).toBeLessThanOrEqual(BLOB.w * 0.721);
        expect(h * scale).toBeLessThanOrEqual(BLOB.h * 0.721);
      }
    }
  });
});
