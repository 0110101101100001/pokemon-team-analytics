import { describe, expect, it } from 'vitest';
import { groupHeldByVersion } from './encounters';

const held = (name, id, details) => ({
  pokemon: { name, url: `https://pokeapi.co/api/v2/pokemon/${id}/` },
  version_details: details.map(([version, rarity]) => ({ version: { name: version }, rarity })),
});

describe('groupHeldByVersion', () => {
  it('tira as formas de batalha e junta as versões do mesmo jogo', () => {
    const groups = groupHeldByVersion([
      held('absol', 359, [['omega-ruby', 5], ['alpha-sapphire', 5]]),
      held('absol-mega', 10057, [['omega-ruby', 5], ['alpha-sapphire', 5]]),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe('Omega Ruby & Alpha Sapphire');
    expect(groups[0].holders.map((holder) => holder.name)).toEqual(['absol']);
    expect(groups[0].holders[0]).toMatchObject({ id: 359, chance: 5, exclusiveTo: null });
  });

  it('ordena do jogo mais antigo ao mais novo e marca o que é de uma versão só', () => {
    const groups = groupHeldByVersion([
      held('chansey', 113, [['sword', 50], ['red', 5]]),
      held('happiny', 440, [['diamond', 50], ['shield', 50]]),
    ]);
    expect(groups.map((group) => group.key)).toEqual(['red-blue', 'diamond-pearl', 'sword-shield']);
    const swsh = groups.at(-1).holders;
    expect(swsh.map((holder) => [holder.name, holder.exclusiveTo])).toEqual([['chansey', ['Sword']], ['happiny', ['Shield']]]);
  });
});
