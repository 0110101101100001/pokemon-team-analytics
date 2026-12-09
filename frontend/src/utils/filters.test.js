import { describe, expect, it } from 'vitest';
import { createFilter, createFiltersMatcher, filterLabel, withFilter } from './filters';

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
    const gmax = withFilter([], createFilter('gmax', 'with'));
    expect(withFilter(gmax, createFilter('gmax', 'without')).map((filter) => filter.value)).toEqual(['without']);
  });
});

describe('filtro de forma regional e a preferência das formas', () => {
  const vulpix = { name: 'vulpix', isForm: false, region: null, regionalForms: ['alola'], types: [], eggGroups: [], generation: 1 };
  const vulpixAlola = { name: 'vulpix-alola', isForm: true, region: 'alola', regionalForms: [], types: [], eggGroups: [], generation: 7 };
  const pikachu = { name: 'pikachu', isForm: false, region: null, regionalForms: [], types: [], eggGroups: [], generation: 1 };
  const list = [vulpix, vulpixAlola, pikachu];

  it('com as formas na grade, só as formas', () => {
    const match = createFiltersMatcher([createFilter('region', 'alola')], {}, { formsShown: true });
    expect(list.filter(match).map((p) => p.name)).toEqual(['vulpix-alola']);
  });

  it('sem as formas, as espécies que têm a forma', () => {
    const match = createFiltersMatcher([createFilter('region', 'any')], {}, { formsShown: false });
    expect([vulpix, pikachu].filter(match).map((p) => p.name)).toEqual(['vulpix']);
    const galar = createFiltersMatcher([createFilter('region', 'galar')], {}, { formsShown: false });
    expect([vulpix, pikachu].filter(galar)).toEqual([]);
  });

  it('a etiqueta vira "Com forma..." sem as formas', () => {
    const filter = createFilter('region', 'alola');
    expect(filterLabel(filter, (t) => t, { formsShown: true })).toBe('Forma de Alola');
    expect(filterLabel(filter, (t) => t, { formsShown: false })).toBe('Com forma de Alola');
  });
});
