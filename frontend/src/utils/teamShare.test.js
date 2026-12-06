import { describe, expect, it } from 'vitest';
import { SHARE_MAX_LENGTH, decodeTeam, encodeTeam, membersFromBuilds } from './teamShare';
import { createBattleSet } from './stats';

const pool = [
  { id: 235, name: 'smeargle', species: 'smeargle', types: ['normal'] },
  { id: 445, name: 'garchomp', species: 'garchomp', types: ['dragon', 'ground'] },
];
const member = (entry, changes = {}) => ({ ...entry, set: { ...createBattleSet(), level: 50, nature: 'jolly', item: 'focus-sash', moves: [{ slug: 'spore' }, null, null, null], ...changes } });

describe('encodeTeam e decodeTeam', () => {
  it('ida e volta preserva espécie, nível, natureza, item e golpes', async () => {
    const text = await encodeTeam([member(pool[0]), member(pool[1], { level: 100 })]);
    const builds = await decodeTeam(text);
    expect(builds.map((build) => [build.species, build.level, build.nature, build.item])).toEqual([
      ['Smeargle', 50, 'Jolly', 'Focus Sash'],
      ['Garchomp', 100, 'Jolly', 'Focus Sash'],
    ]);
    expect(builds[0].moves).toEqual(['Spore']);
  });

  it('texto quebrado, grande demais ou com build inválida não passa', async () => {
    expect(await decodeTeam('zzzz')).toBeNull();
    expect(await decodeTeam('x' + 'a'.repeat(10))).toBeNull();
    expect(await decodeTeam('j' + 'a'.repeat(SHARE_MAX_LENGTH))).toBeNull();
    const bad = 'j' + btoa(JSON.stringify([{ v: 1, species: 'Mew', level: 900 }]));
    expect(await decodeTeam(bad)).toBeNull();
  });
});

describe('membersFromBuilds', () => {
  it('monta os membros, pula espécie desconhecida ou repetida e conta golpes não achados', async () => {
    const builds = await decodeTeam(await encodeTeam([member(pool[0]), member(pool[0]), member(pool[1])]));
    const unknown = { ...builds[1], species: 'Fakemon' };
    const fetchMove = async (slug) => (slug === 'spore' ? null : { slug });
    const { members, skipped, missingMoves } = await membersFromBuilds([builds[0], builds[1], unknown, builds[2]], pool, fetchMove);
    expect(members.map((entry) => entry.name)).toEqual(['smeargle', 'garchomp']);
    expect(skipped).toEqual(['Smeargle', 'Fakemon']);
    expect(missingMoves).toBe(2);
    expect(members[0].set.level).toBe(50);
  });
});
