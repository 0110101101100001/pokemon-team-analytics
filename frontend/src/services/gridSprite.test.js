import { describe, expect, it } from 'vitest';
import { gridSpriteUrl } from './api';

describe('sprite da grade', () => {
  it('pixel art por padrão, arte oficial e HOME pelo estilo', () => {
    expect(gridSpriteUrl(25)).toMatch(/\/pokemon\/25\.png$/);
    expect(gridSpriteUrl(25, 'official')).toMatch(/\/pokemon\/other\/official-artwork\/25\.png$/);
    expect(gridSpriteUrl(25, 'home')).toMatch(/\/pokemon\/other\/home\/25\.png$/);
  });
});
