import { describe, expect, it } from 'vitest';
import { createFilter, withFilter } from './filters';

describe('filtros ativos da Pokédex', () => {
  it('aceita até dois tipos; o terceiro é ignorado', () => {
    const two = withFilter(withFilter([], createFilter('type', 'fire')), createFilter('type', 'flying'));
    expect(two.map((filter) => filter.value)).toEqual(['fire', 'flying']);
    expect(withFilter(two, createFilter('type', 'water'))).toBe(two);
  });

  it('com dois tipos, outros filtros continuam entrando', () => {
    const two = withFilter(withFilter([], createFilter('type', 'fire')), createFilter('type', 'flying'));
    expect(withFilter(two, createFilter('generation', 1))).toHaveLength(3);
  });

  it('não repete um filtro e troca os de valor único', () => {
    const one = withFilter([], createFilter('type', 'fire'));
    expect(withFilter(one, createFilter('type', 'fire'))).toBe(one);
    const mega = withFilter([], createFilter('mega', 'with'));
    expect(withFilter(mega, createFilter('mega', 'without')).map((filter) => filter.value)).toEqual(['without']);
  });
});
