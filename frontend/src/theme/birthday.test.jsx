import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { STATES } from '../copy/states';
import { fxParts } from '../components/ThemeFx';
import { CARD_REFS, PRECEPT_STATES, ZOTE_PRECEPTS, gotchaKnockout, randomPrecept } from './birthday';
import { SHEET_QUOTES } from './sheetQuotes';

describe('referências do aniversário', () => {
  it('o Gotcha! troca só o OHKO garantido e mantém as observações', () => {
    expect(gotchaKnockout('OHKO garantido.')).toBe('Gotcha! Nocaute em um golpe.');
    expect(gotchaKnockout('OHKO garantido (com Stealth Rock).')).toBe('Gotcha! Nocaute em um golpe (com Stealth Rock).');
    expect(gotchaKnockout('2HKO garantido.')).toBe('2HKO garantido.');
  });

  it('o preceito sorteado é um dos do Zote, com número', () => {
    expect(randomPrecept(() => 0)).toEqual({ number: ZOTE_PRECEPTS[0][0], text: ZOTE_PRECEPTS[0][1] });
    expect(randomPrecept(() => 0.999)).toEqual({ number: ZOTE_PRECEPTS.at(-1)[0], text: ZOTE_PRECEPTS.at(-1)[1] });
  });

  it('os preceitos só entram em estados vazios que existem, nunca no erro nem na 404', () => {
    PRECEPT_STATES.forEach((key) => expect(STATES).toHaveProperty(key));
    expect(PRECEPT_STATES.has('networkError')).toBe(false);
    expect(PRECEPT_STATES.has('notFound')).toBe(false);
  });

  it('a página tem lumimoscas', () => {
    const { page } = fxParts('aniversario', { width: 1280, reduced: false });
    expect(renderToStaticMarkup(page)).toContain('fx-lumafly');
  });

  it('cada card tem um enfeite só, e as imagens das falas da ficha existem em public/sprites/temas', () => {
    Object.values(CARD_REFS).forEach((entry) => {
      expect(['note', 'mimic', 'number'].filter((key) => key in entry)).toHaveLength(1);
    });
    const sprite = (file) => fileURLToPath(new URL(`../../public/sprites/temas/${file}`, import.meta.url));
    Object.values(SHEET_QUOTES).forEach((quote) => {
      if (quote.icon) expect(existsSync(sprite(quote.icon))).toBe(true);
    });
  });
});
