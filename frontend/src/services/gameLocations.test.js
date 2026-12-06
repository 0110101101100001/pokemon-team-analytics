import { describe, expect, it } from 'vitest';
import { locationPokemonIds, mergeLocations } from './gameLocations';

describe('mergeLocations', () => {
  it('junta o mesmo local dos arquivos e ordena pelo nome, com números em ordem', () => {
    const merged = mergeLocations([
      ['route-10', 'Route 10', [1]],
      ['route-2', 'Route 2', [2]],
      ['route-2', 'Route 2', [2, 3]],
    ]);
    expect(merged).toEqual([
      { slug: 'route-2', name: 'Route 2', ids: [2, 3] },
      { slug: 'route-10', name: 'Route 10', ids: [1] },
    ]);
  });
});

describe('locationPokemonIds', () => {
  it('inclui a espécie de cada forma', () => {
    const entries = [{ id: 19, number: 19 }, { id: 10091, number: 19 }, { id: 25, number: 25 }];
    expect([...locationPokemonIds({ ids: [10091, 25] }, entries)].sort((a, b) => a - b)).toEqual([19, 25, 10091]);
  });
});
