import { describe, expect, it } from 'vitest';
import { Generations, Pokemon } from '@smogon/calc';
import { engineStatPoints, statPointErrors, validStatPoints } from './statPoints';

const champions = Generations.get(0);
const points = (values) => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...values });

describe('pontos de atributo do Champions', () => {
  it('aceita 0 a 32 por atributo e até 66 no total', () => {
    expect(validStatPoints(points({ spa: 32, spe: 32, hp: 2 }))).toBe(true);
    expect(validStatPoints(points())).toBe(true);
  });

  it('recusa atributo acima de 32, negativo, quebrado ou total acima de 66', () => {
    expect(statPointErrors(points({ atk: 33 }))).toHaveLength(1);
    expect(statPointErrors(points({ atk: -1 }))).toHaveLength(1);
    expect(statPointErrors(points({ atk: 1.5 }))).toHaveLength(1);
    expect(statPointErrors(points({ hp: 32, atk: 32, spe: 3 }))).toEqual(['Total de 67 pontos, acima de 66.']);
    expect(statPointErrors(null)).toHaveLength(1);
    expect(engineStatPoints(points({ atk: 40 }))).toBeNull();
  });

  it('repassa os pontos sem conversão, e a biblioteca chega aos atributos do jogo', () => {
    const evs = engineStatPoints({ spa: 32, hp: 32 });
    expect(evs).toEqual(points({ spa: 32, hp: 32 }));
    const charizard = new Pokemon(champions, 'Charizard-Mega-Y', { level: 50, nature: 'Modest', evs });
    // (159 + 32 + 20) × 1,1 = 232; HP 78 + 32 + 75 = 185.
    expect(charizard.rawStats.spa).toBe(232);
    expect(charizard.rawStats.hp).toBe(185);
  });
});
