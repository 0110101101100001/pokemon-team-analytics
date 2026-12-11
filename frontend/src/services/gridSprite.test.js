import { describe, expect, it } from 'vitest';
import { gridSpriteUrl } from './api';

describe('sprite da grade', () => {
  it('pixel art por padrão, arte oficial e HOME pelo estilo', () => {
    expect(gridSpriteUrl(25)).toMatch(/\/pokemon\/25\.png$/);
    expect(gridSpriteUrl(25, 'official')).toBe('/sprites/grade/oficial/25.webp');
    expect(gridSpriteUrl(25, 'home')).toBe('/sprites/grade/home/25.webp');
  });
});
