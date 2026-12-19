import { describe, expect, it } from 'vitest';
import {
  SMOGON_RULES, championsRules, clampPoints, pointsFromSet, pointsToEvs, rulesOfSaved, showdownMember, toChampionsSet,
} from './teamRules';
import { calcStats, createBattleSet, normalizeBattleSet } from './stats';

const zero = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

describe('regras do time', () => {
  it('times salvos sem a coluna são Smogon', () => {
    expect(rulesOfSaved({ pokemons: [] })).toEqual(SMOGON_RULES);
    expect(rulesOfSaved({ ruleset: 'champions', format_id: 'gen9championsbssregmc' })).toEqual(championsRules('gen9championsbssregmc'));
  });
});

describe('pontos de atributo', () => {
  it('dão os mesmos atributos do Showdown do Champions: base + pontos + 20 (HP: + 75)', () => {
    const base = { hp: 80, atk: 130, def: 60, spa: 40, spd: 80, spe: 120 };
    const points = { ...zero, hp: 2, atk: 32, spe: 32 };
    const stats = calcStats(base, toChampionsSet(createBattleSet(), points));
    expect(stats).toEqual({ hp: 157, atk: 182, def: 80, spa: 60, spd: 100, spe: 172 });
    expect(pointsToEvs(points)).toEqual({ ...zero, hp: 12, atk: 252, spe: 252 });
  });

  it('limitam cada atributo a 32 e o total a 66', () => {
    const points = { ...zero, atk: 32, spe: 32 };
    expect(clampPoints(points, 'hp', 10)).toBe(2);
    expect(clampPoints(points, 'atk', 40)).toBe(32);
  });

  it('leem EVs do texto do Showdown do Champions como pontos e convertem EVs comuns', () => {
    expect(pointsFromSet({ evs: { ...zero, hp: 2, atk: 32, spe: 32 } })).toEqual({ ...zero, hp: 2, atk: 32, spe: 32 });
    expect(pointsFromSet({ evs: { ...zero, atk: 252, spe: 252, hp: 4 } })).toEqual({ ...zero, hp: 1, atk: 32, spe: 32 });
  });

  it('sobrevivem a salvar e carregar o time', () => {
    const set = toChampionsSet(createBattleSet(), { ...zero, hp: 4 });
    expect(pointsFromSet(normalizeBattleSet(JSON.parse(JSON.stringify(set))))).toEqual({ ...zero, hp: 4 });
  });

  it('vão no campo de EVs do texto do Showdown', () => {
    const member = { name: 'x', set: toChampionsSet(createBattleSet(), { ...zero, atk: 32 }) };
    expect(showdownMember(member).set.evs.atk).toBe(32);
    expect(toChampionsSet(createBattleSet()).level).toBe(50);
  });
});
