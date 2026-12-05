import { describe, expect, it } from 'vitest';
import { KNOWN_ITEMS, itemGroups } from './battleModifiers';

const labelOf = (groups, slug) => groups.flatMap((group) => group.items).find(([item]) => item === slug)[1];

describe('itens da calculadora', () => {
  it('os nomes dos tipos seguem o idioma pedido', () => {
    expect(labelOf(itemGroups('pt'), 'charcoal')).toBe('Charcoal · Fogo ×1,2');
    expect(labelOf(itemGroups('en'), 'charcoal')).toBe('Charcoal · Fire ×1,2');
  });

  it('os mesmos itens nos dois idiomas', () => {
    const slugs = (groups) => groups.flatMap((group) => group.items.map(([slug]) => slug));
    expect(slugs(itemGroups('en'))).toEqual(slugs(itemGroups('pt')));
    expect(KNOWN_ITEMS.has('charcoal')).toBe(true);
  });
});
