import { describe, expect, it, vi } from 'vitest';
import { championsTeamMembers, tournamentTeamName } from './championsTeam';
import { SAVED_TEAM_NAME_MAX } from './savedTeams';

vi.mock('../services/championsMeta', async (actual) => ({
  ...(await actual()),
  fetchChampionsBuilds: vi.fn(async (key) => ({
    'fmt|Gengar': [
      { item: 'Gengarite', ability: 'Cursed Body', moves: ['Shadow Ball', 'Sludge Bomb', 'Protect', 'Icy Wind'] },
      { item: 'Focus Sash', ability: 'Cursed Body', moves: ['Shadow Ball', 'Protect', 'Trick Room', 'Will-O-Wisp'] },
    ],
  })[key] ?? []),
}));
vi.mock('./defaultSpread', () => ({
  fetchChampionsSet: vi.fn(async (entry) => (entry.name === 'gengar' ? { nature: 'timid', statPoints: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 } } : null)),
}));
vi.mock('./battleData', () => ({
  loadBattleData: vi.fn(async () => ({ moves: {} })),
  moveSummaryOf: (_data, slug) => ({ slug }),
}));

const entries = new Map([
  ['Gengar', { id: 94, name: 'gengar', number: 94, species: 'gengar', types: ['ghost', 'poison'] }],
  ['Incineroar', { id: 727, name: 'incineroar', number: 727, species: 'incineroar', types: ['fire', 'dark'] }],
]);
const entryOf = (name) => entries.get(name) ?? null;

describe('time de torneio salvo', () => {
  it('a Mega entra como a espécie com a Mega Stone, com a build dela, a natureza e os pontos mais usados', async () => {
    const [gengar, incineroar] = await championsTeamMembers(
      { pokemon: [{ name: 'Gengar-Mega' }, { name: 'Incineroar' }, { name: 'Fora-Da-Grade' }] }, entryOf, 'fmt',
    );
    expect(gengar.name).toBe('gengar');
    expect(gengar.set.item).toBe('gengarite');
    expect(gengar.set.ability).toBe('cursed-body');
    expect(gengar.set.moves.map((move) => move?.slug)).toEqual(['shadow-ball', 'sludge-bomb', 'protect', 'icy-wind']);
    expect(gengar.set.nature).toBe('timid');
    expect(gengar.set.statPoints).toMatchObject({ spa: 32, spe: 32, hp: 2 });
    expect(gengar.set.level).toBe(50);
    // Sem build nem uso, o set fica vazio; quem não está na grade sai do time.
    expect(incineroar.set.item).toBe('');
    expect(incineroar.set.moves.every((move) => move === null)).toBe(true);
  });

  it('o nome é "Jogador · Evento" dentro do limite de nome', () => {
    expect(tournamentTeamName({ player: 'LpZ', event: 'Friday Fight' })).toBe('LpZ · Friday Fight');
    const long = tournamentTeamName({ player: 'AdityaKS', event: "Maddo's Cup #14 | 100€ for the Winner | Reg M-D" });
    expect(long).toHaveLength(SAVED_TEAM_NAME_MAX);
    expect(long.endsWith('…')).toBe(true);
    expect(tournamentTeamName({})).toBe('Time de torneio');
  });
});
