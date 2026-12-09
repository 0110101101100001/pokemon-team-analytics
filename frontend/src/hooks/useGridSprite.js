import { useCallback } from 'react';
import { usePreferences } from '../preferences/usePreferences';
import { spriteStyleFor, useDataSaver } from './useDataSaver';
import { gridSpriteUrl, thumbnailSpriteUrl } from '../services/api';
import { useActiveTheme } from '../theme/activeTheme';

/**
 * Sprite dos cards e da Lista da Pokédex: (id) → { src, fallback, pixel }. Segue "Sprite da grade" nas Preferências;
 * com a economia de dados (ou no tema Pokémon Day), sempre a pixel art. `fallback` é a pixel art, para as formas sem arte oficial ou HOME.
 */
export function useGridSprite() {
  const { grid_sprite_style: chosen } = usePreferences().values;
  const style = spriteStyleFor(chosen, useDataSaver(), 'grid', useActiveTheme());
  return useCallback((id) => (style === '2d'
    ? { src: thumbnailSpriteUrl(id), fallback: null, pixel: true }
    : { src: gridSpriteUrl(id, style), fallback: thumbnailSpriteUrl(id), pixel: false }), [style]);
}
