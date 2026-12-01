import { describe, expect, it } from 'vitest';
import { isLengthMeasured } from './heightNote';

describe('medida oficial por formato corporal', () => {
  it('é o comprimento em serpentiformes e quadrúpedes', () => {
    expect(isLengthMeasured('squiggle')).toBe(true);
    expect(isLengthMeasured('quadruped')).toBe(true);
  });

  it('é a altura nos outros formatos e sem dados da espécie', () => {
    expect(isLengthMeasured('upright')).toBe(false);
    expect(isLengthMeasured('fish')).toBe(false);
    expect(isLengthMeasured(undefined)).toBe(false);
  });
});
