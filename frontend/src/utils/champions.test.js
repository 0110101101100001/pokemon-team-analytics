import { describe, expect, it } from 'vitest';
import { entriesBySmogonName, nextSync, speedRows, trends, usageBoard, weekdayAndDay, weightedShares } from './champions';

const ROWS = [
  { name: 'Sneasler', usage_percent: 40, items: { 'Focus Sash': 50, Nothing: 10 }, teammates: { Rillaboom: 50 } },
  { name: 'Rillaboom', usage_percent: 20, items: { 'Focus Sash': 25, 'Assault Vest': 75 }, teammates: { Sneasler: 100, Ditto: 90 } },
];

describe('weightedShares', () => {
  it('soma uso × percentual e ignora Nothing', () => {
    expect(weightedShares(ROWS, 'items')).toEqual([
      { name: 'Focus Sash', percent: 25 },
      { name: 'Assault Vest', percent: 15 },
    ]);
  });
});

describe('entriesBySmogonName', () => {
  const entries = [
    { id: 6, name: 'charizard', species: 'charizard', isForm: false },
    { id: 10035, name: 'charizard-mega-y', species: 'charizard', isForm: true },
    { id: 768, name: 'golisopod', species: 'golisopod', isForm: false },
  ];
  it('casa a forma Mega e cai na espécie base quando a Mega não existe na grade', () => {
    const entryOf = entriesBySmogonName(entries, ['Charizard-Mega-Y', 'Golisopod-Mega', 'Mewtwo']);
    expect(entryOf('Charizard-Mega-Y').id).toBe(10035);
    expect(entryOf('Golisopod-Mega').id).toBe(768);
    expect(entryOf('Mewtwo')).toBeNull();
  });
});

describe('usageBoard', () => {
  it('com snapshot, usa o Pikalytics e calcula a variação de rank', () => {
    const snapshot = [
      { pokemon: 'Rillaboom', rank: 1, tier_letter: 'S', usage_percent: '52.5', win_rate: '50', brought_percent: '65.6', lead_percent: '40.6' },
      { pokemon: 'Charizard', rank: 2, tier_letter: 'A', usage_percent: '30', win_rate: '51', brought_percent: '60', lead_percent: '50' },
      { pokemon: 'Volcarona', rank: 3, tier_letter: 'C', usage_percent: '10', win_rate: null, brought_percent: null, lead_percent: null },
    ];
    const previous = [{ pokemon: 'Rillaboom', rank: 2, tier_letter: 'A' }, { pokemon: 'Charizard', rank: 1, tier_letter: 'S' }];
    const builds = [{ species: 'Charizard', form: 'Charizard-Mega-Y', mega: true }];
    const { source, rows } = usageBoard({ snapshot, previous, builds });
    expect(source).toBe('pikalytics');
    expect(rows[0]).toMatchObject({ name: 'Rillaboom', usage: 52.5, delta: 1, previousTier: 'A', mega: false });
    expect(rows[1]).toMatchObject({ name: 'Charizard', delta: -1, mega: true });
    expect(rows[2].delta).toBeNull();
    expect(trends(rows)).toEqual({ rising: [rows[0]], falling: [rows[1]] });
  });

  it('sem snapshot, junta as Megas na linha da espécie e o win rate pela espécie', () => {
    const smogonRows = [
      { name: 'Charizard-Mega-Y', usage_percent: 20 },
      { name: 'Sneasler', usage_percent: 25 },
      { name: 'Charizard', usage_percent: 10 },
    ];
    const { source, rows } = usageBoard({ smogonRows, winRates: { Charizard: 52 } });
    expect(source).toBe('smogon');
    expect(rows.map((row) => row.name)).toEqual(['Charizard', 'Sneasler']);
    expect(rows[0]).toMatchObject({ usage: 30, win: 52, mega: true, megas: [{ name: 'Charizard-Mega-Y', usage: 20 }] });
    expect(trends(rows)).toEqual({ rising: [], falling: [] });
  });
});

describe('usageBoard com as Megas dos times de torneio', () => {
  it('sem Megas na Smogon, as sublinhas vêm do Limitless, inclusive pela forma de onde a Mega sai', () => {
    const snapshot = [
      { pokemon: 'Charizard', rank: 1, tier_letter: 'A', usage_percent: '30' },
      { pokemon: 'Floette-Eternal', rank: 2, tier_letter: 'B', usage_percent: '12' },
    ];
    const teamMegas = [
      { form: 'Charizard-Mega-Y', species: 'Charizard', percent: 18.4, share: 85, win_rate: 52.1 },
      { form: 'Charizard-Mega-X', species: 'Charizard', percent: 3.2, share: 15, win_rate: null },
      { form: 'Floette-Mega', species: 'Floette-Eternal', percent: 9, win_rate: 49 },
    ];
    const { megaSource, rows } = usageBoard({ snapshot, teamMegas });
    expect(megaSource).toBe('limitless');
    expect(rows[0].megas).toEqual([
      { name: 'Charizard-Mega-Y', usage: 18.4, share: 85, species: 'Charizard', win: 52.1 },
      { name: 'Charizard-Mega-X', usage: 3.2, share: 15, species: 'Charizard', win: null },
    ]);
    expect(rows[0].mega).toBe(true);
    // Um resumo gravado antes da parte da espécie existir: share fica nulo.
    expect(rows[1].megas).toEqual([{ name: 'Floette-Mega', usage: 9, share: null, species: 'Floette-Eternal', win: 49 }]);
  });

  it('com Megas na Smogon, elas mandam e levam o win rate do mês', () => {
    const smogonRows = [{ name: 'Charizard-Mega-Y', usage_percent: 20 }, { name: 'Charizard', usage_percent: 10 }];
    const teamMegas = [{ form: 'Charizard-Mega-X', species: 'Charizard', percent: 5, win_rate: 50 }];
    const { megaSource, rows } = usageBoard({ smogonRows, teamMegas, winRates: { 'Charizard-Mega-Y': 53 } });
    expect(megaSource).toBe('smogon');
    expect(rows[0].megas).toEqual([{ name: 'Charizard-Mega-Y', usage: 20, win: 53 }]);
  });
});

describe('speedRows', () => {
  it('no nível 50: neutra e positiva com 32 pontos, Scarf e Tailwind sobre a positiva, Trick Room sem pontos', () => {
    const entries = { Charizard: { id: 6, name: 'charizard' }, Sneasler: { id: 903, name: 'sneasler' } };
    const rows = speedRows({
      roster: [{ pokemon: 'Charizard' }, { pokemon: 'Charizard-Mega-Y' }, { pokemon: 'Sneasler' }, { pokemon: 'Missing' }],
      entryOf: (name) => entries[name.replace(/-Mega.*/, '')] ?? null,
      baseSpeedOf: (id) => ({ 6: 100, 903: 120 })[id] ?? null,
      megas: [{ name: 'charizard-mega-y', id: 10035, stats: [78, 104, 78, 159, 115, 100] }],
      top: new Set(['Charizard']),
    });
    expect(rows.map((row) => row.name)).toEqual(['Sneasler', 'Charizard', 'Charizard-Mega-Y']);
    expect(rows[1]).toMatchObject({ base: 100, neutral: 152, positive: 167, scarf: 250, tailwind: 334, trickRoom: 108, top: true });
    expect(rows[2]).toMatchObject({ entry: { id: 10035 }, top: true });
    expect(rows[0].top).toBe(false);
  });
});

describe('nextSync', () => {
  it('é a próxima terça às 09:00 UTC', () => {
    expect(nextSync(new Date('2026-12-19T12:00:00Z')).toISOString()).toBe('2026-12-22T09:00:00.000Z');
    expect(nextSync(new Date('2026-12-22T08:59:00Z')).toISOString()).toBe('2026-12-22T09:00:00.000Z');
    expect(nextSync(new Date('2026-12-22T09:00:00Z')).toISOString()).toBe('2026-12-29T09:00:00.000Z');
    expect(weekdayAndDay(new Date('2026-12-22T12:00:00Z'))).toBe('terça, 22/12');
  });
});
