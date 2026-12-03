import { describe, expect, it } from 'vitest';
import { itemName } from './itemNames';

describe('itemName', () => {
  it('usa o nome oficial quando o slug perde pontuação ou acento', () => {
    expect(itemName('kings-rock')).toBe('King’s Rock');
    expect(itemName('never-melt-ice')).toBe('Never-Melt Ice');
    expect(itemName('poke-ball')).toBe('Poké Ball');
  });

  it('monta TMs e o resto pelo slug', () => {
    expect(itemName('tm01')).toBe('TM01');
    expect(itemName('life-orb')).toBe('Life Orb');
    expect(itemName('')).toBe('');
  });
});
