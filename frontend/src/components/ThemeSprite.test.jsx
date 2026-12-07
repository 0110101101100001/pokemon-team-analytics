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

it('os iniciais de Ventos e Ondas vêm de um arquivo local, sem PokeAPI', () => {
  const html = (id) => renderToStaticMarkup(<ThemeSprite theme={THEMES.find((theme) => theme.id === id)} />);
  expect(html('ventos-ondas')).toContain('src="/sprites/temas/ventos-ondas.png"');
  expect(html('darkrai')).toContain('/pokemon/shiny/491.png');
  expect(html('ninetales-shiny')).toContain('/pokemon/shiny/38.png');
});
