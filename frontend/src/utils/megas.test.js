import { describe, expect, it } from 'vitest';
import { MEGAS, filterMegas, megaAsEntry, megaDebutLabel, megaGeneration, splitMegaFilters } from './megas';

const byName = (name) => MEGAS.find((mega) => mega.name === name);

describe('Megas', () => {
  it('liga cada Mega à pedra e à forma base', () => {
    expect(byName('charizard-mega-x')).toMatchObject({ base: 'charizard', stone: 'charizardite-x', types: ['fire', 'dragon'] });
    expect(byName('kyogre-primal')).toMatchObject({ stone: 'blue-orb', isPrimal: true });
    expect(byName('rayquaza-mega').stone).toBeNull();
  });

  it('calcula a diferença de atributos para a forma base', () => {
    const mega = byName('charizard-mega-x');
    expect(mega.total - mega.baseTotal).toBe(100);
    expect(mega.typesChanged).toBe(true);
    expect(byName('venusaur-mega').typesChanged).toBe(false);
  });

  it('separa as Megas de X / Y das de Legends: Z-A', () => {
    expect(megaGeneration('charizard-mega-x')).toBe(6);
    expect(megaGeneration('raichu-mega-x')).toBe(9);
    expect(megaDebutLabel(9)).toBe('9ª geração · Legends: Z-A');
    expect(megaGeneration('charizard')).toBeNull();
  });

  it('filtra por Pokémon, pedra e tipo', () => {
    expect(filterMegas(MEGAS, { term: 'charizardite' }).map((mega) => mega.name)).toEqual(['charizard-mega-x', 'charizard-mega-y']);
    expect(filterMegas(MEGAS, { term: 'charizard', types: ['dragon'] }).map((mega) => mega.name)).toEqual(['charizard-mega-x']);
    expect(filterMegas(MEGAS, { term: '', types: ['fire', 'dragon'] }).map((mega) => mega.name)).toContain('charizard-mega-x');
    expect(filterMegas(MEGAS, { term: '', types: ['fire', 'dragon'] }).map((mega) => mega.name)).not.toContain('charizard-mega-y');
  });

  it('separa os filtros da Mega, as habilidades e os da forma base', () => {
    const filters = [
      { type: 'type', value: 'dragon' },
      { type: 'generation', value: '6' },
      { type: 'ability', value: 'tough-claws' },
      { type: 'move', value: 'earthquake' },
      { type: 'builds', value: 'with' },
    ];
    const { own, abilities, base } = splitMegaFilters(filters);
    expect(own.map((f) => f.type)).toEqual(['type', 'generation']);
    expect(abilities).toEqual(['tough-claws']);
    expect(base.map((f) => f.type)).toEqual(['move', 'builds']);
  });

  it('monta a entrada da Mega sobre a da forma base', () => {
    const base = { name: 'charizard', id: 6, number: 6, types: ['fire', 'flying'], generation: 1, region: null, rarity: 'common', eggGroups: ['monster', 'dragon'] };
    expect(megaAsEntry(byName('charizard-mega-x'), base)).toMatchObject({
      name: 'charizard-mega-x', number: 6, types: ['fire', 'dragon'], generation: 6, rarity: 'common', eggGroups: ['monster', 'dragon'],
    });
  });
});
