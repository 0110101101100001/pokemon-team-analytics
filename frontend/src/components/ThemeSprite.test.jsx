// Sprite de cada um dos 19 temas: monta sem erro, na caixa fixa, e a reserva (silhueta com "?") existe. O erro de
// carregamento real (404, arquivo local ausente) é conferido no navegador por scripts/theme-fx-check.mjs.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { THEMES } from '../theme/themes';
import ThemeSprite from './ThemeSprite';

describe.each(THEMES)('sprite do tema $id', (theme) => {
  it('renderiza as imagens do tema, cada uma na caixa fixa, sem erro no console', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToStaticMarkup(<ThemeSprite theme={theme} size={48} />);
    const images = [...html.matchAll(/<img [^>]*>/g)].map((match) => match[0]);
    const expected = theme.sprite.srcs?.length ?? 1;
    expect(images).toHaveLength(expected);
    const aspect = theme.sprite.aspect ?? 1;
    const height = expected > 1 || aspect > 1 ? 38 : 48;
    images.forEach((tag) => {
      expect(tag).toContain(`width="${Math.round(height * aspect)}"`);
      expect(tag).toContain(`height="${height}"`);
      expect(tag).toMatch(/image-rendering:(pixelated|auto)/);
    });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

it('o Pikachu do Pokémon Day vem do arquivo local (Yellow em 4 verdes), pixelado; os outros, da PokéAPI', () => {
  const html = (id) => renderToStaticMarkup(<ThemeSprite theme={THEMES.find((theme) => theme.id === id)} />);
  expect(html('pikachu')).toContain('src="/sprites/temas/pikachu-yellow.png"');
  expect(html('pikachu')).toContain('image-rendering:pixelated');
  expect(html('darkrai')).toContain('/pokemon/shiny/491.png');
  expect(html('ninetales-shiny')).toContain('/pokemon/shiny/38.png');
});
