import { describe, expect, it } from 'vitest';
import { spriteScale } from './spriteFit';

const BLOB = { w: 106, h: 96 };
const FILLED = 96 * 0.72;
const size = (side) => spriteScale({ w: side, h: side }, BLOB) * side;

describe('spriteScale', () => {
  it('deixa todos grandes, pequenos ou não', () => {
    for (const side of [10, 20, 30, 40, 50, 60, 69, 90]) expect(size(side)).toBeGreaterThanOrEqual(FILLED * 0.88);
  });

  it('prefere um múltiplo inteiro logo abaixo quando fica perto', () => {
    // 69.12 / 22 ≈ 3.14 → 3; 69.12 / 20 ≈ 3.46, e 3 ficaria 13% abaixo: fica 3.46.
    expect(spriteScale({ w: 22, h: 22 }, BLOB)).toBe(3);
    expect(spriteScale({ w: 20, h: 20 }, BLOB)).toBeCloseTo(FILLED / 20, 5);
  });

  it('os grandes encolhem para caber na mancha', () => {
    expect(spriteScale({ w: 96, h: 90 }, BLOB)).toBeCloseTo(FILLED / 90, 5);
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
