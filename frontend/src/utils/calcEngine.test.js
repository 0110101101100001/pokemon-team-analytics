import { describe, expect, it } from 'vitest';
import { createField, createMoveSlot, createSideConditions, resolveSlot } from '../components/calc/calcState';
import battleData from '../data/battle-data.json';
import { moveSummaryOf } from './battleData';
import { calculateDamage } from './calcEngine';

// Atributos no nível 50 com IV 31, como a calculadora os entrega: Charizard-Mega-Y Modest com 252 de AtqE e
// Incineroar Careful com 252 de HP e 4 de DefE.
const CHARIZARD_Y = {
  species: 'charizard', form: 'charizard-mega-y', level: 50, types: ['fire', 'flying'], originalTypes: ['fire', 'flying'], tera: '',
  boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, item: 'charizardite-y', ability: 'drought', status: '',
  stats: { hp: 153, atk: 124, def: 98, spa: 232, spd: 135, spe: 152 },
};
const INCINEROAR = {
  species: 'incineroar', level: 50, types: ['fire', 'dark'], originalTypes: ['fire', 'dark'], tera: '',
  boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, item: '', ability: 'intimidate', status: '',
  stats: { hp: 202, atk: 135, def: 110, spa: 100, spd: 122, spe: 80 },
};
const PIKACHU = {
  species: 'pikachu', level: 50, types: ['electric'], originalTypes: ['electric'], tera: '',
  boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, item: '', ability: 'static', status: '',
  stats: { hp: 142, atk: 107, def: 60, spa: 102, spd: 70, spe: 142 },
};

const hit = (slug, { attacker = CHARIZARD_Y, defender = INCINEROAR, field: extra = {}, attackerSide = {}, defenderSide = {} } = {}) => {
  const field = { ...createField(), weather: 'sun', ...extra };
  const move = resolveSlot(createMoveSlot(moveSummaryOf(battleData, slug)), null, { attacker, field });
  return calculateDamage({
    attacker, defender, move, field,
    attackerSide: { ...createSideConditions(), ...attackerSide },
    defenderSide: { ...createSideConditions(), ...defenderSide },
  });
};
const range = (result) => [result.rolls[0], result.rolls.at(-1)];

describe('duplas', () => {
  // Conferido em calc.pokemonshowdown.com: 252+ SpA Charizard-Mega-Y Heat Wave vs. 252 HP / 4+ SpD Incineroar in Sun.
  it('Heat Wave em dois alvos perde 25%, igual ao Showdown', () => {
    expect(range(hit('heat-wave', { field: { gameType: 'doubles' } }))).toEqual([57, 68]);
    expect(range(hit('heat-wave'))).toEqual([76, 90]);
  });

  it('"Acerta os dois" desligado tira a redução', () => {
    expect(range(hit('heat-wave', { field: { gameType: 'doubles', spread: false } }))).toEqual([76, 90]);
  });

  it('golpe de alvo único não muda em duplas', () => {
    expect(range(hit('flamethrower', { field: { gameType: 'doubles' } }))).toEqual(range(hit('flamethrower')));
  });

  it('Helping Hand, Battery e Power Spot sobem o dano; Friend Guard baixa', () => {
    const base = hit('flamethrower', { field: { gameType: 'doubles' } }).rolls.at(-1);
    const doubles = (sides) => hit('flamethrower', { field: { gameType: 'doubles' }, ...sides }).rolls.at(-1);
    expect(doubles({ attackerSide: { helpingHand: true } })).toBeGreaterThan(base * 1.45);
    expect(doubles({ attackerSide: { battery: true } })).toBeGreaterThan(base * 1.25);
    expect(doubles({ attackerSide: { powerSpot: true } })).toBeGreaterThan(base * 1.25);
    expect(doubles({ defenderSide: { friendGuard: true } })).toBeLessThan(base * 0.8);
  });

  it('Beads of Ruin de um aliado baixa a DefE do alvo', () => {
    const base = hit('flamethrower', { field: { gameType: 'doubles' } }).rolls.at(-1);
    expect(hit('flamethrower', { field: { gameType: 'doubles', ruin: { beads: true } } }).rolls.at(-1)).toBeGreaterThan(base * 1.2);
  });

  it('Follow Me é só informativo: a conta não muda', () => {
    const base = hit('flamethrower', { field: { gameType: 'doubles' } });
    expect(hit('flamethrower', { field: { gameType: 'doubles' }, defenderSide: { followMe: true } }).rolls).toEqual(base.rolls);
  });
});

describe('mecânicas do Champions', () => {
  it('usa a geração 0 com as Megas novas e dá o mesmo Heat Wave', () => {
    const result = hit('heat-wave', { field: { gameType: 'doubles', ruleset: 'champions' } });
    expect(range(result)).toEqual([57, 68]);
    expect(result.showdownDesc).toContain('Charizard-Mega-Y');
  });

  it('Light Ball dobra o ataque do Pikachu', () => {
    const field = { ruleset: 'champions', weather: '' };
    const without = hit('thunderbolt', { attacker: PIKACHU, field }).rolls.at(-1);
    const withBall = hit('thunderbolt', { attacker: { ...PIKACHU, item: 'light-ball' }, field }).rolls.at(-1);
    expect(withBall / without).toBeGreaterThan(1.9);
  });

  it('Life Orb multiplica por 1,3', () => {
    const field = { ruleset: 'champions' };
    const without = hit('flamethrower', { field }).rolls.at(-1);
    const orb = hit('flamethrower', { attacker: { ...CHARIZARD_Y, item: 'life-orb', form: 'charizard' }, field }).rolls.at(-1);
    expect(orb / hit('flamethrower', { attacker: { ...CHARIZARD_Y, item: '', form: 'charizard' }, field }).rolls.at(-1)).toBeCloseTo(1.3, 1);
    expect(without).toBeGreaterThan(0);
  });

  it('Pokémon fora do Champions cai nas mecânicas da geração 9 sem perder habilidade', () => {
    const garchomp = { ...INCINEROAR, species: 'necrozma', types: ['psychic'], originalTypes: ['psychic'], ability: 'prism-armor' };
    const champions = hit('flamethrower', { defender: garchomp, field: { ruleset: 'champions' } });
    const smogon = hit('flamethrower', { defender: garchomp });
    expect(champions.rolls).toEqual(smogon.rolls);
  });
});
