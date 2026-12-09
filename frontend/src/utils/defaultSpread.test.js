import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBattleSet } from './stats';

const prefs = { default_spread: 'offense' };
vi.mock('../preferences/usePreferences', () => ({ preferencesStore: { getState: () => ({ values: prefs }) } }));
vi.mock('./battleData', () => ({
  loadBattleData: () => Promise.resolve({}),
  // Garchomp: ataque físico maior que o especial.
  baseStatsOf: (_data, id) => (id === 445 ? { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 } : null),
}));

const smogon = { names: ['Garchomp'], spreads: {} };
vi.mock('../services/smogonMeta', () => ({
  fetchSmogonNames: () => Promise.resolve(smogon.names),
  fetchSmogonStats: (_name, tier) => Promise.resolve({ spreads: smogon.spreads[tier] ?? {} }),
}));

const { applyDefaultSpread, topSmogonSpread } = await import('./defaultSpread');

// Imita o setState do App: guarda o time e aplica as funções que recebe.
function teamStore(team) {
  const store = { team, setTeam: (update) => { store.team = update(store.team); } };
  return store;
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('applyDefaultSpread', () => {
  beforeEach(() => {
    prefs.default_spread = 'offense';
    prefs.default_format = 'ou';
    smogon.spreads = {};
  });

  it('aplica os EVs e a natureza da preferência em quem entrou com o set vazio', async () => {
    const store = teamStore([{ id: 445, name: 'garchomp', set: createBattleSet() }]);
    applyDefaultSpread(store.setTeam, { id: 445 });
    await flush();
    expect(store.team[0].set.nature).toBe('adamant');
    expect(store.team[0].set.evs).toMatchObject({ atk: 252, spe: 252, hp: 4 });
  });

  it('não mexe em um set que já foi editado', async () => {
    const edited = { ...createBattleSet(), nature: 'jolly' };
    const store = teamStore([{ id: 445, name: 'garchomp', set: edited }]);
    applyDefaultSpread(store.setTeam, { id: 445 });
    await flush();
    expect(store.team[0].set).toBe(edited);
  });

  it('com "Mais usado na Smogon", puxa o spread mais usado no tier do formato padrão', async () => {
    prefs.default_spread = 'smogon';
    smogon.spreads = { gen9ou: { 'Jolly:0/252/0/0/4/252': 40, 'Adamant:0/252/0/0/4/252': 20 } };
    const store = teamStore([{ id: 445, name: 'garchomp', species: 'garchomp', isForm: false, set: createBattleSet() }]);
    applyDefaultSpread(store.setTeam, { id: 445, name: 'garchomp', species: 'garchomp', isForm: false });
    await flush();
    expect(store.team[0].set.nature).toBe('jolly');
    expect(store.team[0].set.evs).toEqual({ hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 });
  });

  it('sem dados no tier do formato, usa o OU', async () => {
    prefs.default_spread = 'smogon';
    prefs.default_format = 'vgc';
    smogon.spreads = { gen9ou: { 'Jolly:0/252/0/0/4/252': 40 } };
    const store = teamStore([{ id: 445, name: 'garchomp', species: 'garchomp', isForm: false, set: createBattleSet() }]);
    applyDefaultSpread(store.setTeam, { id: 445, name: 'garchomp', species: 'garchomp', isForm: false });
    await flush();
    expect(store.team[0].set.nature).toBe('jolly');
  });

  it('com "Sem EVs" não faz nada', async () => {
    prefs.default_spread = 'none';
    const set = createBattleSet();
    const store = teamStore([{ id: 445, name: 'garchomp', set }]);
    applyDefaultSpread(store.setTeam, { id: 445 });
    await flush();
    expect(store.team[0].set).toBe(set);
  });
});

describe('newMemberSet', () => {
  it('usa o nível da preferência', async () => {
    const { newMemberSet } = await import('./defaultSpread');
    prefs.default_level = 50;
    expect(newMemberSet().level).toBe(50);
    prefs.default_level = 100;
    expect(newMemberSet().level).toBe(100);
  });

  it('ignora um nível fora do intervalo', async () => {
    const { newMemberSet } = await import('./defaultSpread');
    prefs.default_level = 'abc';
    expect(newMemberSet().level).toBe(100);
  });
});

describe('topSmogonSpread', () => {
  it('pula "Other" e entradas fora do formato', () => {
    expect(topSmogonSpread({ Other: 50, 'Bold:252/0/252/0/4/0': 10 })).toEqual({
      nature: 'bold', evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
    });
    expect(topSmogonSpread({ Other: 50 })).toBeNull();
    expect(topSmogonSpread(undefined)).toBeNull();
  });
});
