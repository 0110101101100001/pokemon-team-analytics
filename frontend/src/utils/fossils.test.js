import { describe, expect, it } from 'vitest';
import { isFossil } from './fossils';
import { createFilter, createFiltersMatcher } from './filters';

describe('fósseis', () => {
  it('marca os revividos de fóssil e as evoluções', () => {
    expect(isFossil(142)).toBe(true);
    expect(isFossil(697)).toBe(true);
    expect(isFossil(883)).toBe(true);
    expect(isFossil(6)).toBe(false);
  });

  it('o filtro da Pokédex deixa só os fósseis', () => {
    const matches = createFiltersMatcher([createFilter('fossil', 'with')]);
    expect(matches({ isFossil: true, types: [], eggGroups: [] })).toBe(true);
    expect(matches({ isFossil: false, types: [], eggGroups: [] })).toBe(false);
  });
});
