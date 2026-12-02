import { describe, expect, it } from 'vitest';
import { createBattleSet, normalizeBattleSet, withSpread } from './stats';

describe('normalizeBattleSet', () => {
  it('aceita um set salvo antes de habilidade e Tera existirem', () => {
    const old = {
      level: 100,
      nature: 'jolly',
      item: 'choice-scarf',
      evs: { hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: [{ slug: 'earthquake', type: 'ground' }, null, null, null],
    };
    const set = normalizeBattleSet(old);
    expect(set).toMatchObject({ nature: 'jolly', item: 'choice-scarf', ability: '', teraType: null });
    expect(set.moves[0].slug).toBe('earthquake');
  });

  it('mantém habilidade e Tera válidos', () => {
    expect(normalizeBattleSet({ ability: 'protosynthesis', teraType: 'stellar' })).toMatchObject({
      ability: 'protosynthesis',
      teraType: 'stellar',
    });
  });

  it('troca valores inválidos por vazio', () => {
    expect(normalizeBattleSet({ ability: 'Proto Synthesis!', teraType: 'shadow' })).toMatchObject({ ability: '', teraType: null });
    expect(normalizeBattleSet({ ability: 42, teraType: 7 })).toMatchObject({ ability: '', teraType: null });
  });

  it('sem set, devolve o padrão', () => {
    expect(normalizeBattleSet(null)).toEqual(createBattleSet());
  });
});

describe('distribuição padrão da calculadora', () => {
  const garchomp = { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 };
  const blissey = { hp: 255, atk: 10, def: 10, spa: 75, spd: 135, spe: 55 };

  it('ofensivo: o ataque mais alto, Velocidade e 4 em HP', () => {
    const set = withSpread(createBattleSet(), garchomp, 'offense');
    expect(set.nature).toBe('adamant');
    expect(set.evs).toEqual({ hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 });
    expect(withSpread(createBattleSet(), blissey, 'offense').nature).toBe('modest');
  });

  it('defensivo: HP, a defesa mais alta e 4 na outra', () => {
    const set = withSpread(createBattleSet(), blissey, 'bulk');
    expect(set.nature).toBe('calm');
    expect(set.evs).toEqual({ hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 });
    expect(withSpread(createBattleSet(), garchomp, 'bulk').nature).toBe('impish');
  });

  it('sem distribuição, o set fica como veio', () => {
    const set = createBattleSet();
    expect(withSpread(set, garchomp, 'none')).toBe(set);
  });
});
