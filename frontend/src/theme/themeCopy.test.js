import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STATES } from '../copy/states';
import { monthTypeFor } from './monthType';
import { PETROVA_COPY, PETROVA_THEME } from './petrova';
import { THEME_QUOTES } from './sheetQuotes';
import { SEARCH_STATES } from './themeCopy';
import { THEME_SOUNDS } from './themeSound';
import { THEME_IDS } from './themes';
import { NIGHTS_COPY, NIGHTS_THEME } from './whiteNights';

const THEMED = [[PETROVA_THEME, PETROVA_COPY], [NIGHTS_THEME, NIGHTS_COPY]];

describe('textos dos temas de livros (Nickit e Mr. Rime)', () => {
  it('o personagem só fala em buscas que existem, nunca onde a dica ensina a usar', () => {
    SEARCH_STATES.forEach((key) => expect(STATES).toHaveProperty(key));
    ['favorites', 'history', 'teams', 'builds', 'networkError', 'notFound', 'pokedexSuggestion']
      .forEach((key) => expect(SEARCH_STATES.has(key), key).toBe(false));
  });

  it.each(THEMED)('%s: tem todos os textos, e os avisos dizem o que aconteceu, além da referência', (id, copy) => {
    expect(THEME_IDS).toContain(id);
    expect(copy.lines.length).toBeGreaterThanOrEqual(4);
    [copy.speaker, copy.networkError, copy.notFound.title, copy.notFound.description].forEach((text) => expect(text).toBeTruthy());
    expect(copy.favorite('Snom')).toMatch(/Snom.*favoritos/);
    expect(copy.joined('Snom', '2/6')).toContain('Snom entrou no time (2/6)');
    expect(copy.full(6)).toContain('time já tem 6 Pokémon');
    expect(copy.saved).toContain('Build salva');
  });

  it('Rocky conta em base 6: seis é 10', () => {
    expect(PETROVA_COPY.full(6)).toBe('O time já tem 6 Pokémon. Em eridiano, 10.');
  });

  it.each([
    [PETROVA_THEME, 2, 'dark', 'Março Sombrio'],
    [NIGHTS_THEME, 10, 'ice', 'Novembro Gelado'],
  ])('%s: o atalho do tipo do mês só vale no mês dele', (id, month, type, label) => {
    expect(monthTypeFor(id, new Date(2027, month, 1))).toMatchObject({ type, label });
    expect(monthTypeFor(id, new Date(2027, month + 1, 0))).toMatchObject({ type, label });
    expect(monthTypeFor(id, new Date(2027, month, 0))).toBeNull();
    expect(monthTypeFor(id, new Date(2027, month + 1, 1))).toBeNull();
    expect(monthTypeFor('smeargle', new Date(2027, month, 1))).toBeNull();
  });

  it('as falas da ficha são de Pokémon que existem; as da Taumoeba, que entregam a história, ficam de fora', () => {
    const index = readFileSync(new URL('../data/pokedex-index.json', import.meta.url), 'utf8');
    THEMED.forEach(([id]) => Object.entries(THEME_QUOTES[id]).forEach(([name, quote]) => {
      expect(index, `${id}: ${name}`).toMatch(new RegExp(`"${name}(-[a-z-]+)?"`));
      expect(typeof quote).toBe('string');
    }));
    ['solosis', 'duosion', 'reuniclus'].forEach((name) => expect(THEME_QUOTES[PETROVA_THEME]).not.toHaveProperty(name));
    expect(THEME_QUOTES[PETROVA_THEME].crustle).toBe(THEME_QUOTES.heracross.crustle);
    Object.keys(THEME_QUOTES).forEach((id) => expect(THEME_IDS).toContain(id));
  });

  it('os sons são só de temas que existem', () => {
    Object.entries(THEME_SOUNDS).forEach(([id, { play, description }]) => {
      expect(THEME_IDS).toContain(id);
      expect(typeof play).toBe('function');
      expect(description).toContain('ao favoritar');
    });
  });
});
