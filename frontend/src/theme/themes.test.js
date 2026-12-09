// Contraste de cada tema (WCAG 2.1), lido direto de themes.css: uma paleta nova que não passe quebra o CI.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { THEMES, THEME_IDS } from './themes';
import { contrast, css, html, paletteOf, resolve } from './contrastTokens';

// [texto, fundo, mínimo]
const PAIRS = [
  ['ink', 'bg', 4.5],
  ['ink', 'surface', 4.5],
  ['accent-text', 'bg', 4.5],
  ['accent-text', 'surface', 4.5],
  ['on-accent', 'accent-fill', 4.5],
  ['header-ink', 'header', 4.5],
  ['secondary-icon', 'bg', 3],
  ['secondary-icon', 'surface', 3],
  // Derivados usados como texto ou borda de campo.
  ['ink-soft', 'bg', 4.5],
  ['ink-soft', 'surface', 4.5],
  ['muted', 'bg', 4.5],
  ['muted', 'surface', 4.5],
  ['secondary-text', 'bg', 4.5],
  ['secondary-text', 'surface', 4.5],
  ['danger', 'bg', 4.5],
  ['danger', 'surface', 4.5],
  ['good', 'bg', 4.5],
  ['good', 'surface', 4.5],
  // Faixas de efetividade (cores fixas) com o texto claro fixo: ficha, Calculadora de defesa.
  ['fixed-light', 'eff-weak-4', 4.5],
  ['fixed-light', 'eff-weak-2', 4.5],
  ['fixed-light', 'eff-resist-2', 4.5],
  ['fixed-light', 'eff-resist-4', 4.5],
  // Células da Tabela de tipos, com e sem o destaque de linha/coluna.
  ['chart-x2-text', 'chart-x2-bg', 4.5],
  ['chart-half-text', 'chart-half-bg', 4.5],
  ['ink', 'chart-zero-bg', 4.5],
  ['chart-x2-text', 'chart-x2-bg-hl', 4.5],
  ['chart-half-text', 'chart-half-bg-hl', 4.5],
  ['ink', 'chart-zero-bg-hl', 4.5],
  ['magenta', 'surface', 4.5],
  ['smogon', 'surface', 4.5],
  ['ink', 'surface-2', 4.5],
  ['border-strong', 'bg', 3],
  ['header-ink', 'header-solid', 4.5],
  ['header-placeholder', 'header', 4.5],
  ['on-accent', 'accent-fill-hover', 4.5],
];

describe('temas', () => {
  it('o contorno suave dos cards (themes-personality.css) vale para todos os temas escuros, e só para eles', () => {
    const personality = readFileSync(new URL('./themes-personality.css', import.meta.url), 'utf8');
    const block = personality.match(/:is\(([^{]+)\)\s*\{\s*--card-border:[^;]*color-mix/);
    expect(block, 'regra do contorno dos temas escuros').not.toBeNull();
    const ids = [...block[1].matchAll(/data-theme="([\w-]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(THEMES.filter((theme) => theme.mode === 'dark').map((theme) => theme.id));
  });

  it('a lista de ids é a mesma em themes.js, themes.css e no script do index.html', () => {
    // O bloco `[data-theme='id'][data-theme]` (derivados presos de um tema) não conta como outro tema.
    const cssIds = [...css.matchAll(/\[data-theme='([\w-]+)'\](?!\[)/g)].map((m) => m[1]);
    expect(cssIds).toEqual(THEME_IDS);
    const inline = html.match(/var THEMES = \[([^\]]+)\]/);
    expect(inline, 'script de tema no <head>').not.toBeNull();
    expect(inline[1].match(/[\w-]+/g)).toEqual(THEME_IDS);
  });

  it('a cor do theme-color no script do <head> é o --header de cada tema', () => {
    const headers = html.match(/var HEADERS = \{([^}]+)\}/);
    expect(headers, 'mapa HEADERS no <head>').not.toBeNull();
    const inline = Object.fromEntries([...headers[1].matchAll(/'?([\w-]+)'?:\s*'(#[0-9a-f]{6})'/gi)].map((m) => [m[1], m[2].toLowerCase()]));
    for (const id of THEME_IDS) expect(inline[id], id).toBe(paletteOf(id).header.toLowerCase());
  });

  // Fios dos chips de tipo, onde o tema define um opaco: ≥3:1 com a superfície (contorno de elemento, não texto).
  it.each(THEME_IDS)('fios opacos dos chips de tipo de %s têm 3:1 com a superfície', (id) => {
    const palette = paletteOf(id);
    for (const token of ['chip-edge', 'chip-edge-pale']) {
      if (!palette[token] || palette[token] === 'initial') continue;
      const edge = resolve(`var(--${token})`, palette);
      if (edge[3] < 1) continue;
      expect(contrast(edge, resolve('var(--surface)', palette)), `${id}: ${token}`).toBeGreaterThanOrEqual(3);
    }
  });

  describe.each(THEME_IDS)('%s', (id) => {
    const palette = paletteOf(id);
    it.each(PAIRS)('%s sobre %s ≥ %s', (fg, bg, min) => {
      const ratio = contrast(resolve(`var(--${fg})`, palette), resolve(`var(--${bg})`, palette));
      expect(Number(ratio.toFixed(2)), `${id}: ${fg}/${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
    });
  });
});
