import { describe, expect, it } from 'vitest';
import { entriesBySmogonName, megaByStone, speedRows, teamCores, topCores, trends, usageBoard, weightedShares } from './champions';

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

describe('topCores', () => {
  it('faz a média das duas visões do par e ignora quem não está no formato', () => {
    expect(topCores(ROWS)).toEqual([{ pokemon: ['Rillaboom', 'Sneasler'], percent: 20 }]);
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
  const stones = megaByStone([{ name: 'charizard-mega-y', stone: 'charizardite-y' }]);

  it('com snapshot, usa o Pikalytics e calcula a variação de rank', () => {
    const snapshot = [
      { pokemon: 'Rillaboom', rank: 1, tier_letter: 'S', usage_pct: '52.5', win_rate_pct: '50', brought_pct: '65.6', lead_pct: '40.6' },
      { pokemon: 'Charizard', rank: 2, tier_letter: 'A', usage_pct: '30', win_rate_pct: '51', brought_pct: '60', lead_pct: '50' },
      { pokemon: 'Volcarona', rank: 3, tier_letter: 'C', usage_pct: '10', win_rate_pct: null, brought_pct: null, lead_pct: null },
    ];
    const previous = [{ pokemon: 'Rillaboom', rank: 2, tier_letter: 'A' }, { pokemon: 'Charizard', rank: 1, tier_letter: 'S' }];
    const builds = [{ pokemon: 'Charizard', item: 'Charizardite Y' }];
    const { source, rows } = usageBoard({ snapshot, previous, builds, stones });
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

describe('teamCores', () => {
  it('conta a % de times com o par, com a Mega pela espécie', () => {
    const teams = [
      { pokemon: [{ name: 'Rillaboom' }, { name: 'Charizard-Mega-Y' }] },
      { pokemon: [{ name: 'Charizard' }, { name: 'Rillaboom' }, { name: 'Sneasler' }] },
    ];
    expect(teamCores(teams, 1)).toEqual([{ pokemon: ['Charizard', 'Rillaboom'], percent: 100 }]);
  });
});

describe('speedRows', () => {
  it('lista o roster e as Megas, da mais rápida para a mais lenta', () => {
    const entries = { Charizard: { id: 6, isForm: false }, Snorlax: { id: 143, isForm: false } };
    const rows = speedRows({
      roster: [
        { pokemon: 'Snorlax', mega_capable: false },
        { pokemon: 'Charizard', mega_capable: true },
        { pokemon: 'Charizard-Mega-Y', mega_capable: false },
      ],
      entryOf: (name) => entries[name] ?? null,
      baseStats: { 6: [78, 84, 78, 109, 85, 100], 143: [160, 110, 65, 65, 110, 30] },
      megas: [{ name: 'charizard-mega-y', id: 10035, baseId: 6, stats: [78, 104, 78, 159, 115, 100] }],
      top: new Set(['Charizard']),
    });
    expect(rows.map((row) => [row.name, row.positive, row.top])).toEqual([
      ['Charizard', 167, true], ['Charizard-Mega-Y', 167, true], ['Snorlax', 90, false],
    ]);
    expect(rows[2].trickRoom).toBe(45);
  });
});
