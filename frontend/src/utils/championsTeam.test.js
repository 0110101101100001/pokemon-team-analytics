import { describe, expect, it, vi } from 'vitest';
import {
  championsTeamMembers, daysAgo, filterTeams, placingLabel, showdownPaste, tournamentTeamName,
} from './championsTeam';
import { SAVED_TEAM_NAME_MAX } from './savedTeams';

vi.mock('./defaultSpread', () => ({
  fetchChampionsSet: vi.fn(async (entry) => (entry.name === 'gengar'
    ? { nature: 'timid', statPoints: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 } }
    : { nature: 'adamant', statPoints: { hp: 32, atk: 32, def: 0, spa: 0, spd: 2, spe: 0 } })),
}));
vi.mock('./battleData', () => ({
  loadBattleData: vi.fn(async () => ({ moves: {} })),
  moveSummaryOf: (_data, slug) => ({ slug }),
}));

const member = (species, overrides = {}) => ({
  species, form: species, item: null, ability: null, moves: [], mega: false, nature: null, ...overrides,
});

const GENGAR = member('Gengar', {
  form: 'Gengar-Mega', item: 'Gengarite', ability: 'Cursed Body', mega: true, nature: 'Timid',
  moves: ['Shadow Ball', 'Sludge Bomb', 'Protect', 'Icy Wind'],
});
const INCINEROAR = member('Incineroar', {
  item: 'Sitrus Berry', ability: 'Intimidate', nature: 'Careful', moves: ['Fake Out', 'Flare Blitz', 'Parting Shot', 'Knock Off'],
});
const TEAM = {
  player_name: 'LpZ', tournament: { name: 'Friday Fight' }, archetypes: ['perish_trap'],
  pokemon: [GENGAR, INCINEROAR, member('Indeedee-F', { moves: ['Follow Me'] })],
};

const entries = new Map([
  ['Gengar', { id: 94, name: 'gengar', number: 94, species: 'gengar', types: ['ghost', 'poison'] }],
  ['Incineroar', { id: 727, name: 'incineroar', number: 727, species: 'incineroar', types: ['fire', 'dark'] }],
]);
const entryOf = (name) => entries.get(name) ?? null;

describe('time de torneio do Limitless', () => {
  it('o paste do Showdown traz a Mega como a espécie com a pedra e os sets da lista', () => {
    expect(showdownPaste({ pokemon: [GENGAR, member('Indeedee-F', { moves: ['Follow Me'] })] })).toBe([
      'Gengar @ Gengarite', 'Ability: Cursed Body', 'Level: 50', 'Timid Nature',
      '- Shadow Ball', '- Sludge Bomb', '- Protect', '- Icy Wind',
      '', 'Indeedee-F', 'Level: 50', '- Follow Me',
    ].join('\n'));
  });

  it('vai ao Team Builder com o set da lista e os pontos da Smogon só quando a natureza bate', async () => {
    const [gengar, incineroar, ...rest] = await championsTeamMembers(TEAM, entryOf, 'fmt');
    expect(rest).toEqual([]);
    expect(gengar.name).toBe('gengar');
    expect(gengar.set.item).toBe('gengarite');
    expect(gengar.set.ability).toBe('cursed-body');
    expect(gengar.set.moves.map((move) => move?.slug)).toEqual(['shadow-ball', 'sludge-bomb', 'protect', 'icy-wind']);
    expect(gengar.set.nature).toBe('timid');
    expect(gengar.set.statPoints).toMatchObject({ spa: 32, spe: 32, hp: 2 });
    expect(gengar.set.level).toBe(50);
    expect(incineroar.set.nature).toBe('careful');
    expect(Object.values(incineroar.set.statPoints).every((value) => value === 0)).toBe(true);
  });

  it('os filtros de arquétipo e de Pokémon se combinam, e a espécie acha a Mega', () => {
    const other = { ...TEAM, archetypes: ['tailwind'], pokemon: [INCINEROAR] };
    expect(filterTeams([TEAM, other], { pokemon: 'Incineroar' })).toHaveLength(2);
    expect(filterTeams([TEAM, other], { pokemon: 'Incineroar', archetype: 'tailwind' })).toEqual([other]);
    expect(filterTeams([TEAM, other], { pokemon: 'gengar-mega' })).toEqual([TEAM]);
    expect(filterTeams([TEAM, other], { pokemon: 'inciner' })).toHaveLength(2);
    expect(filterTeams([TEAM, other], { pokemon: 'Gengar' })).toEqual([TEAM]);
    expect(filterTeams([TEAM, other], {})).toHaveLength(2);
  });

  it('a build da aba Uso vai ao Team Builder com os próprios pontos', async () => {
    const points = { hp: 32, atk: 0, def: 2, spa: 0, spd: 32, spe: 0 };
    const [incineroar] = await championsTeamMembers({ pokemon: [{ ...INCINEROAR, points }] }, entryOf, 'fmt');
    expect(incineroar.set.statPoints).toMatchObject(points);
  });

  it('datas relativas e colocação', () => {
    const now = new Date(2026, 11, 19, 10);
    expect(daysAgo('2026-12-19T08:00:00', now)).toBe('hoje');
    expect(daysAgo('2026-12-18T23:00:00', now)).toBe('ontem');
    expect(daysAgo('2026-12-16T18:00:00', now)).toBe('há 3 dias');
    expect(daysAgo('2026-12-01T18:00:00', now)).toBe('há 2 semanas');
    expect(placingLabel(1)).toBe('campeão');
    expect(placingLabel(5)).toBe('5º lugar');
    expect(placingLabel(null)).toBeNull();
  });

  it('o nome salvo é "Jogador · Evento" dentro do limite de nome', () => {
    expect(tournamentTeamName(TEAM)).toBe('LpZ · Friday Fight');
    const long = tournamentTeamName({ player_name: 'AdityaKS', tournament: { name: "Maddo's Cup #14 | 100€ for the Winner | Reg M-D" } });
    expect(long).toHaveLength(SAVED_TEAM_NAME_MAX);
    expect(long.endsWith('…')).toBe(true);
    expect(tournamentTeamName({})).toBe('Time de torneio');
  });
});
