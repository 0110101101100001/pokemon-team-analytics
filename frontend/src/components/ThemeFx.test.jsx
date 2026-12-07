// ThemeFx sem DOM (o projeto não tem jsdom, e o brief não deixa trazer dependência): o que cada tema monta sai de
// fxParts, renderizado com react-dom/server. A troca de tema no DOM real é conferida por scripts/theme-fx-check.mjs.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_IDS, THEMES, fxFor } from '../theme/themes';
import { fxParts, seeded } from './ThemeFx';

const SPECIAL = ['delibird', 'scorbunny', 'ventos-ondas'];
const fxCss = readFileSync(fileURLToPath(new URL('../theme/theme-fx.css', import.meta.url)), 'utf8');

const markup = (fx, options) => {
  const { inside, edge, page } = fxParts(fx, options);
  return renderToStaticMarkup(<>{inside}{edge}{page}</>);
};
// Elementos com a classe exata (fx-flake não conta fx-flake-fall).
const count = (html, className) => [...html.matchAll(/class="([^"]*)"/g)].filter((match) => match[1].split(/\s+/).includes(className)).length;

describe('ThemeFx', () => {
  it('só os três especiais têm decoração; os outros 16 não montam nada', () => {
    expect(THEME_IDS.filter((id) => fxFor(id))).toEqual(SPECIAL);
    expect(fxFor('smeargle')).toBeNull();
    expect(fxFor('id-que-nao-existe')).toBeNull();
  });

  it.each(THEMES.filter((theme) => theme.fx).map((theme) => [theme.id, theme.fx]))('%s (%s) monta alguma coisa', (id, fx) => {
    const { inside, edge, page } = fxParts(fx, { width: 1280, reduced: false });
    expect(inside.length + edge.length + (page ? 1 : 0)).toBeGreaterThan(0);
  });

  it('natal: 14 flocos no header e 28 na página; no celular, a metade', () => {
    const desktop = markup('natal', { width: 1280, reduced: false });
    expect(count(desktop, 'fx-flake')).toBe(14 + 28);
    const phone = markup('natal', { width: 412, reduced: false });
    expect(count(phone, 'fx-flake')).toBe(7 + 14);
  });

  it('natal: uma lâmpada por caída inteira de 64px, nunca além da janela', () => {
    expect(count(markup('natal', { width: 1280, reduced: false }), 'fx-bulb')).toBe(20);
    expect(count(markup('natal', { width: 412, reduced: false }), 'fx-bulb')).toBe(6);
  });

  it('páscoa: 5 ovos; no celular, 3', () => {
    expect(count(markup('pascoa', { width: 1280, reduced: false }), 'fx-egg')).toBe(5);
    expect(count(markup('pascoa', { width: 412, reduced: false }), 'fx-egg')).toBe(3);
  });

  it('movimento reduzido: sem neve nem vento; luzes, ovos e ondas ficam (parados pelo CSS)', () => {
    const natal = markup('natal', { width: 1280, reduced: true });
    expect(count(natal, 'fx-flake')).toBe(0);
    expect(count(natal, 'fx-bulb')).toBeGreaterThan(0);
    expect(markup('ondas', { width: 1280, reduced: true })).not.toContain('fx-wind');
    expect(count(markup('pascoa', { width: 1280, reduced: true }), 'fx-egg')).toBe(5);
  });

  it('movimento reduzido: o CSS desliga toda animação na raiz marcada e na media query do sistema', () => {
    expect(fxCss).toMatch(/\.fx-root\[data-reduced\] \*,[\s\S]*?animation: none !important/);
    expect(fxCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?animation: none !important/);
    // Só transform e opacity nos keyframes: nada que rode na thread principal a cada quadro.
    const keyframes = [...fxCss.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((match) => match[1]);
    for (const body of keyframes) {
      const properties = [...body.matchAll(/([a-z-]+):/g)].map((match) => match[1]);
      properties.forEach((property) => expect(['transform', 'opacity']).toContain(property));
    }
  });

  it('a semente fixa gera as mesmas posições a cada montagem', () => {
    expect(markup('natal', { width: 1280, reduced: false })).toBe(markup('natal', { width: 1280, reduced: false }));
    const a = seeded(7);
    const b = seeded(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('preferência "Efeitos do tema"', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function stubStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    const localStorage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
    vi.stubGlobal('window', { localStorage });
    return data;
  }

  it('começa ligada e grava "off" e "on" em smearglepedia-theme-fx', async () => {
    const data = stubStorage();
    const { getThemeFxEnabled, setThemeFxEnabled, THEME_FX_STORAGE_KEY } = await import('../theme/themeFxPreference');
    expect(THEME_FX_STORAGE_KEY).toBe('smearglepedia-theme-fx');
    expect(getThemeFxEnabled()).toBe(true);
    setThemeFxEnabled(false);
    expect(data.get('smearglepedia-theme-fx')).toBe('off');
    expect(getThemeFxEnabled()).toBe(false);
    setThemeFxEnabled(true);
    expect(data.get('smearglepedia-theme-fx')).toBe('on');
  });

  it('lê o "off" guardado ao carregar', async () => {
    stubStorage({ 'smearglepedia-theme-fx': 'off' });
    const { getThemeFxEnabled } = await import('../theme/themeFxPreference');
    expect(getThemeFxEnabled()).toBe(false);
  });
});
