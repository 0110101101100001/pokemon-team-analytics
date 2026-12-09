import { describe, expect, it } from 'vitest';
import { groupHeldByVersion, withHeldItems } from './encounters';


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

describe('groupHeldByVersion', () => {
  const holder = (name, id, ...details) => ({
    pokemon: { name, url: `https://pokeapi.co/api/v2/pokemon/${id}/` },
    version_details: details.map(([version, rarity]) => ({ version: { name: version }, rarity })),
  });

  it('tira quem não aparece selvagem na versão; versões sem dados de encontro ficam como estão', () => {
    const groups = groupHeldByVersion(
      [holder('dratini', 147, ['emerald', 5], ['firered', 5], ['scarlet', 5]), holder('seadra', 117, ['emerald', 5])],
      { emerald: [117], firered: [147] },
    );
    const holders = Object.fromEntries(groups.map((g) => [g.key, g.holders.map((h) => h.name)]));
    expect(holders).toEqual({ emerald: ['seadra'], frlg: ['dratini'], 'scarlet-violet': ['dratini'] });
  });
});
