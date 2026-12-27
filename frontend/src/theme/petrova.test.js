import { describe, expect, it } from 'vitest';
import { STATES } from '../copy/states';
import { ROCKY_LINES, ROCKY_STATES, amazeMessage, bumpMessage, isDarkMonth, randomRockyLine, sixMessage } from './petrova';
import { PETROVA_QUOTES, SHEET_QUOTES } from './sheetQuotes';

describe('Devoradores de Estrelas (tema do Nickit)', () => {
  it('a fala sorteada é uma das do Rocky, e ele só fala em buscas que existem, nunca onde a dica ensina a usar', () => {
    expect(randomRockyLine(() => 0)).toBe(ROCKY_LINES[0]);
    expect(randomRockyLine(() => 0.999)).toBe(ROCKY_LINES.at(-1));
    ROCKY_STATES.forEach((key) => expect(STATES).toHaveProperty(key));
    ['favorites', 'history', 'teams', 'builds', 'networkError', 'notFound', 'pokedexSuggestion']
      .forEach((key) => expect(ROCKY_STATES.has(key), key).toBe(false));
  });

  it('os avisos dizem o que aconteceu, além da referência', () => {
    expect(amazeMessage('Nickit')).toBe('Nickit nos favoritos. Amaze! Amaze! Amaze!');
    expect(bumpMessage('Nickit', '2/6')).toBe('Fist my bump! Nickit entrou no time (2/6).');
    // Seis, em base 6, é 10.
    expect(sixMessage(6)).toBe('O time já tem 6 Pokémon. Em eridiano, 10.');
  });

  it('o atalho Março Sombrio só vale em março', () => {
    expect(isDarkMonth(new Date(2027, 1, 28))).toBe(false);
    expect(isDarkMonth(new Date(2027, 2, 1))).toBe(true);
    expect(isDarkMonth(new Date(2027, 2, 31))).toBe(true);
    expect(isDarkMonth(new Date(2027, 3, 1))).toBe(false);
  });

  it('a ficha tem as falas do tema, sem as da Taumoeba, que entregam a história', () => {
    expect(PETROVA_QUOTES.crustle).toBe(SHEET_QUOTES.crustle);
    expect(PETROVA_QUOTES).toHaveProperty('nickit');
    ['solosis', 'duosion', 'reuniclus'].forEach((name) => expect(PETROVA_QUOTES).not.toHaveProperty(name));
    Object.values(PETROVA_QUOTES).forEach((quote) => expect(typeof quote).toBe('string'));
  });
});
