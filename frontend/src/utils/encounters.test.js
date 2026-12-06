import { describe, expect, it } from 'vitest';
import { withHeldItems } from './encounters';


describe('withHeldItems', () => {
  const held = (item, ...details) => ({ item: { name: item }, version_details: details.map(([version, rarity]) => ({ version: { name: version }, rarity })) });

  it('põe os itens só nos jogos com local de encontro', () => {
    const groups = [{ key: 'emerald', label: 'Emerald', locations: [{ id: 'x' }] }, { key: 'sword-shield', label: 'Sword & Shield', locations: [{ id: 'y' }] }];
    const merged = withHeldItems(groups, [
      held('leftovers', ['ruby', 100], ['sapphire', 100], ['emerald', 100]),
      held('chesto-berry', ['firered', 100], ['leafgreen', 100]),
      held('lum-berry', ['sword', 5]),
    ]);
    expect(merged.map((g) => g.key)).toEqual(['emerald', 'sword-shield']);
    expect(merged[0].heldItems).toEqual([{ name: 'leftovers', chance: 100, rarity: { label: 'Garantido', tone: 'guaranteed' }, exclusiveTo: null }]);
    expect(merged[1].heldItems[0].exclusiveTo).toEqual(['Sword']);
  });

  it('sem itens, os jogos ficam iguais com a lista vazia', () => {
    expect(withHeldItems([{ key: 'x-y', label: 'X & Y', locations: [] }], undefined)[0].heldItems).toEqual([]);
  });
});
