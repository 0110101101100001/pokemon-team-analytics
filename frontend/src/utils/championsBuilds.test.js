import { describe, expect, it } from 'vitest';
import { deltaTone, filterBuilds, sortBuilds, speciesMatching } from './championsBuilds';

const build = (form, overrides = {}) => ({
  species: form.split('-Mega')[0], form, types: ['Grass'], mega: form.includes('-Mega'), item: null, ability: null,
  moves: [], teams: 30, win_rate: 50, win_delta: 0, super_effective: [], resisted: [], tier_letter: null, ...overrides,
});

const RILLA_GLIDE = build('Rillaboom', { item: 'Miracle Seed', moves: ['Grassy Glide', 'Wood Hammer', 'High Horsepower', 'Fake Out'], teams: 80, tier_letter: 'S', win_rate: 54, super_effective: ['Incineroar', 'Heatran'] });
const RILLA_VEST = build('Rillaboom', { item: 'Assault Vest', moves: ['Grassy Glide', 'U-turn', 'Fake Out', 'Knock Off'], teams: 40, tier_letter: 'S', win_rate: 49, resisted: ['Heatran'] });
const ZARD = build('Charizard-Mega-Y', { types: ['Fire', 'Flying'], item: 'Charizardite Y', moves: ['Heat Wave', 'Solar Beam'], teams: 60, tier_letter: 'A', win_rate: 58, super_effective: ['Rillaboom'] });
const BUILDS = [RILLA_VEST, ZARD, RILLA_GLIDE];

describe('builds do Champions', () => {
  it('as builds de uma espécie viram linhas separadas e a busca acha golpe e item', () => {
    expect(filterBuilds(BUILDS, { term: 'rillaboom' })).toEqual([RILLA_VEST, RILLA_GLIDE]);
    expect(filterBuilds(BUILDS, { term: 'u-turn' })).toEqual([RILLA_VEST]);
    expect(filterBuilds(BUILDS, { term: 'charizardite' })).toEqual([ZARD]);
  });

  it('tier, tipo e só Megas se combinam', () => {
    expect(filterBuilds(BUILDS, { type: 'fire' })).toEqual([ZARD]);
    expect(filterBuilds(BUILDS, { megasOnly: true })).toEqual([ZARD]);
    expect(filterBuilds(BUILDS, { tier: 'S', term: 'miracle' })).toEqual([RILLA_GLIDE]);
  });

  it('ordena por times, win rate ou cobertura', () => {
    expect(sortBuilds(BUILDS, 'teams')).toEqual([RILLA_GLIDE, ZARD, RILLA_VEST]);
    expect(sortBuilds(BUILDS, 'win_rate')).toEqual([ZARD, RILLA_GLIDE, RILLA_VEST]);
    expect(sortBuilds(BUILDS, 'coverage')).toEqual([RILLA_GLIDE, ZARD, RILLA_VEST]);
  });

  it('a diferença de win rate abaixo de meio ponto fica neutra', () => {
    expect(deltaTone(2.1)).toBe('good');
    expect(deltaTone(-0.6)).toBe('bad');
    expect(deltaTone(0.4)).toBe('flat');
    expect(deltaTone(null)).toBe('flat');
  });

  it('a visão Por Pokémon acha a espécie pelo golpe ou item das builds', () => {
    expect([...speciesMatching(BUILDS, 'knock off')]).toEqual(['Rillaboom']);
    expect([...speciesMatching(BUILDS, 'heat wave')]).toEqual(['Charizard']);
  });
});
