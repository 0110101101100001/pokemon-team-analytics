import { describe, expect, it } from 'vitest';
import { hasGenderDifference } from './genderDifferences';
import { createFilter, createFiltersMatcher } from './filters';

describe('diferença de gênero', () => {
  it('vale para a espécie base e para as formas de macho e fêmea, não para as outras formas', () => {
    expect(hasGenderDifference(3, 'venusaur', false)).toBe(true);
    expect(hasGenderDifference(678, 'meowstic-female', true)).toBe(true);
    expect(hasGenderDifference(20, 'raticate-alola', true)).toBe(false);
    expect(hasGenderDifference(6, 'charizard', false)).toBe(false);
  });

  it('o filtro deixa só quem tem a diferença', () => {
    const matches = createFiltersMatcher([createFilter('gender', 'with')]);
    expect(matches({ hasGenderDiff: true, types: [], eggGroups: [] })).toBe(true);
    expect(matches({ hasGenderDiff: false, types: [], eggGroups: [] })).toBe(false);
  });
});
