import { describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: {} }));

const { baseSpecies, inRoster, isMega, rosterIds } = await import('./championsMeta');

describe('nomes do Champions', () => {
  it('separa a espécie base das Megas, no nome do Smogon e no da PokéAPI', () => {
    expect(baseSpecies('Charizard-Mega-Y')).toBe('Charizard');
    expect(baseSpecies('Golisopod-Mega')).toBe('Golisopod');
    expect(baseSpecies('charizard-mega-x')).toBe('charizard');
    expect(baseSpecies('Meganium')).toBe('Meganium');
    expect(isMega('Floette-Mega')).toBe(true);
    expect(isMega('Ninetales-Alola')).toBe(false);
  });

  it('o roster lista espécies: a Mega é legal quando a base é, e as formas regionais contam pelo nome', () => {
    const ids = rosterIds([{ pokemon: 'Charizard' }, { pokemon: 'Ninetales-Alola' }]);
    expect(inRoster(ids, 'Charizard-Mega-Y')).toBe(true);
    expect(inRoster(ids, 'charizard-mega-y')).toBe(true);
    expect(inRoster(ids, 'ninetales-alola')).toBe(true);
    expect(inRoster(ids, 'Ninetales')).toBe(false);
    expect(inRoster(ids, 'Heatran')).toBe(false);
  });
});
