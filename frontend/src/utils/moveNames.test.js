import { describe, expect, it } from 'vitest';
import { moveName } from './moveNames';

describe('moveName', () => {
  it('usa o nome oficial quando o slug perde hífen, apóstrofo ou vírgula', () => {
    expect(moveName('u-turn')).toBe('U-turn');
    expect(moveName('will-o-wisp')).toBe('Will-O-Wisp');
    expect(moveName('kings-shield')).toBe('King’s Shield');
    expect(moveName('10-000-000-volt-thunderbolt')).toBe('10,000,000 Volt Thunderbolt');
  });

  it('monta o resto pelo slug', () => {
    expect(moveName('flamethrower')).toBe('Flamethrower');
    expect(moveName('close-combat')).toBe('Close Combat');
    expect(moveName('')).toBe('');
  });
});
