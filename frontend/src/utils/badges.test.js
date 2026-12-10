import { describe, expect, it } from 'vitest';
import { badgeSpriteUrl } from './badges';

describe('badgeSpriteUrl', () => {
  it('acha a insígnia pelo nome', () => {
    expect(badgeSpriteUrl('Boulder Badge', 'Kanto')).toBe('/sprites/insignias/1.png');
    expect(badgeSpriteUrl('Water Badge', 'Galar')).toBe('/sprites/insignias/52.png');
  });

  it('separa nomes repetidos por região', () => {
    expect(badgeSpriteUrl('Water Badge', 'Paldea')).toBe('/sprites/insignias/73.png');
    expect(badgeSpriteUrl('Fairy Badge', 'Kalos')).toBe('/sprites/insignias/48.png');
    expect(badgeSpriteUrl('Fairy Badge', 'Galar')).toBe('/sprites/insignias/56.png');
  });

  it('sem insígnia conhecida, null', () => {
    expect(badgeSpriteUrl(null, 'Kanto')).toBeNull();
    expect(badgeSpriteUrl('Jungle Badge', 'Orre')).toBeNull();
  });
});
