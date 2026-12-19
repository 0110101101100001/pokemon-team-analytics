import { describe, expect, it } from 'vitest';
import { entriesBySmogonName, topCores, weightedShares } from './champions';
import { championsFilter, createFiltersMatcher, filterKey, withFilter } from './filters';

const ROWS = [
  { name: 'Sneasler', usage_percent: 40, items: { 'Focus Sash': 50, Nothing: 10 }, teammates: { Rillaboom: 50 } },
  { name: 'Rillaboom', usage_percent: 20, items: { 'Focus Sash': 25, 'Assault Vest': 75 }, teammates: { Sneasler: 100, Ditto: 90 } },
];

describe('weightedShares', () => {
  it('soma uso × percentual e ignora Nothing', () => {
    expect(weightedShares(ROWS, 'items')).toEqual([
      { name: 'Focus Sash', percent: 25 },
      { name: 'Assault Vest', percent: 15 },
    ]);
  });
});

describe('topCores', () => {
  it('faz a média das duas visões do par e ignora quem não está no formato', () => {
    expect(topCores(ROWS)).toEqual([{ pokemon: ['Rillaboom', 'Sneasler'], percent: 20 }]);
  });
});

describe('entriesBySmogonName', () => {
  const entries = [
    { id: 6, name: 'charizard', species: 'charizard', isForm: false },
    { id: 10035, name: 'charizard-mega-y', species: 'charizard', isForm: true },
    { id: 768, name: 'golisopod', species: 'golisopod', isForm: false },
  ];
  it('casa a forma Mega e cai na espécie base quando a Mega não existe na grade', () => {
    const entryOf = entriesBySmogonName(entries, ['Charizard-Mega-Y', 'Golisopod-Mega', 'Mewtwo']);
    expect(entryOf('Charizard-Mega-Y').id).toBe(10035);
    expect(entryOf('Golisopod-Mega').id).toBe(768);
    expect(entryOf('Mewtwo')).toBeNull();
  });
});

describe('filtro do Champions', () => {
  const format = { id: 'gen9championsvgc2026regmc', regulation: 'M-C' };
  it('etiqueta com a regulation, um formato por vez e casa pelo Set resolvido', () => {
    const filter = championsFilter(format);
    expect(filter.label).toBe('Legal no Champions (Reg M-C)');
    const other = championsFilter({ id: 'gen9championsbssregmc', regulation: 'M-C' });
    expect(withFilter([filter], other)).toEqual([other]);
    const matches = createFiltersMatcher([filter], { [filterKey(filter)]: new Set([6]) });
    expect(matches({ id: 6 })).toBe(true);
    expect(matches({ id: 1 })).toBe(false);
  });
});
