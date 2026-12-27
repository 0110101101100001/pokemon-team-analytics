// Sprite de cada tema: monta sem erro, na caixa fixa, com a pixel art da PokéAPI. O erro de carregamento real (404) é
// conferido no navegador por scripts/theme-fx-check.mjs.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { THEMES } from '../theme/themes';
import ThemeSprite from './ThemeSprite';

describe.each(THEMES)('sprite do tema $id', (theme) => {
  it('renderiza a imagem na caixa fixa, sem erro no console', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToStaticMarkup(<ThemeSprite theme={theme} size={48} />);
    expect(html.match(/<img [^>]*>/g)).toHaveLength(1);
    expect(html).toContain('width="48"');
    expect(html).toContain('height="48"');
    expect(html).toContain('image-rendering:pixelated');
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

it('o shiny vem da pasta shiny da PokéAPI', () => {
  const html = (id) => renderToStaticMarkup(<ThemeSprite theme={THEMES.find((theme) => theme.id === id)} />);
  expect(html('darkrai')).toContain('/pokemon/shiny/491.png');
  expect(html('ninetales-shiny')).toContain('/pokemon/shiny/38.png');
  expect(html('smeargle')).toContain('/pokemon/235.png');
});
