import { describe, expect, it } from 'vitest';
import { filterPool, locationEntries, randomInt, sliceAt, spinRotation, withChosen } from './roulette';

const entry = (id, name, extra = {}) => ({
  id, name, number: id, isForm: false, region: null, generation: 1, types: ['normal'], rarity: 'common', ...extra,
});

const RATTATA = entry(19, 'rattata');
const RATTATA_ALOLA = entry(10091, 'rattata-alola', { number: 19, isForm: true, region: 'alola', generation: 7, types: ['dark', 'normal'] });
const PIKACHU = entry(25, 'pikachu', { types: ['electric'] });
const PIKACHU_FORM = entry(10094, 'pikachu-original-cap', { number: 25, isForm: true, generation: 7, types: ['electric'] });
const MEWTWO = entry(150, 'mewtwo', { types: ['psychic'], rarity: 'legendary' });
const ENTRIES = [RATTATA, RATTATA_ALOLA, PIKACHU, PIKACHU_FORM, MEWTWO];

describe('randomInt', () => {
  it('fica no intervalo', () => {
    for (let at = 0; at < 200; at += 1) {
      const value = randomInt(7);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(7);
    }
    expect(randomInt(1)).toBe(0);
  });
});

describe('spinRotation', () => {
  it('para com a fatia escolhida embaixo da seta, sempre para a frente', () => {
    for (const count of [1, 2, 18, 1025]) {
      for (const index of [0, Math.floor(count / 2), count - 1]) {
        for (const current of [0, 137, 4321.5]) {
          const rotation = spinRotation(current, index, count, 0.3);
          expect(sliceAt(rotation, count)).toBe(index);
          expect(rotation - current).toBeGreaterThanOrEqual(6 * 360);
          expect(rotation - current).toBeLessThan(7 * 360);
        }
      }
    }
  });

  it('sem voltas (movimento reduzido), anda menos de uma volta e para na mesma fatia', () => {
    const rotation = spinRotation(250, 7, 18, 0.5, 0);
    expect(sliceAt(rotation, 18)).toBe(7);
    expect(rotation - 250).toBeLessThan(360);
  });

  it('não para na borda da fatia', () => {
    const count = 4;
    for (const offset of [0, 1]) {
      const angle = ((-spinRotation(0, 2, count, offset) % 360) + 360) % 360;
      expect(angle).toBeGreaterThan(2 * 90 + 1);
      expect(angle).toBeLessThan(3 * 90 - 1);
    }
  });
});

describe('filterPool', () => {
  it('sem as formas, só as espécies (e a forma regional pedida)', () => {
    expect(filterPool(ENTRIES).map((e) => e.name)).toEqual(['rattata', 'pikachu', 'mewtwo']);
    expect(filterPool(ENTRIES, { keepRegion: 'alola' }).map((e) => e.name)).toEqual(['rattata', 'rattata-alola', 'pikachu', 'mewtwo']);
    expect(filterPool(ENTRIES, { keepRegion: 'galar' })).toHaveLength(3);
    expect(filterPool(ENTRIES, { includeForms: true })).toHaveLength(5);
  });

  it('geração, tipo e raridade', () => {
    expect(filterPool(ENTRIES, { includeForms: true, generation: '7' }).map((e) => e.name)).toEqual(['rattata-alola', 'pikachu-original-cap']);
    expect(filterPool(ENTRIES, { type: 'electric' }).map((e) => e.name)).toEqual(['pikachu']);
    expect(filterPool(ENTRIES, { rarity: 'legendary' }).map((e) => e.name)).toEqual(['mewtwo']);
    expect(filterPool(ENTRIES, { rarity: 'common' })).toHaveLength(2);
  });

  it('com fossil, só os Pokémon de fóssil', () => {
    const kabuto = entry(140, 'kabuto', { types: ['rock', 'water'], isFossil: true });
    expect(filterPool([...ENTRIES, kabuto], { fossil: true }).map((e) => e.name)).toEqual(['kabuto']);
  });
});

describe('locationEntries', () => {
  it('as entradas do local; sem formas, a forma comum vira a espécie e a regional fica', () => {
    const ids = [10091, 10094];
    expect(locationEntries(ENTRIES, ids).map((e) => e.name)).toEqual(['rattata-alola', 'pikachu']);
    expect(locationEntries(ENTRIES, ids, { includeForms: true }).map((e) => e.name)).toEqual(['rattata-alola', 'pikachu-original-cap']);
    expect(locationEntries(ENTRIES, [25, 10094]).map((e) => e.name)).toEqual(['pikachu']);
  });
});

describe('withChosen', () => {
  it('acrescenta os escolhidos sem repetir', () => {
    expect(withChosen([PIKACHU], [PIKACHU, MEWTWO]).map((e) => e.name)).toEqual(['pikachu', 'mewtwo']);
    expect(withChosen([], [MEWTWO])).toEqual([MEWTWO]);
  });
});
