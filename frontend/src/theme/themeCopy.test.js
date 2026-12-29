import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STATES } from '../copy/states';
import { BERSERK_COPY, BERSERK_THEME } from './berserk';
import { COFFEE_COPY, COFFEE_THEME } from './coffee';
import { FORCE_COPY, FORCE_THEME } from './force';
import { HORROR_COPY, HORROR_THEME } from './horror';
import { ILLUSION_COPY, ILLUSION_THEME } from './illusion';
import { MAGMA_COPY, MAGMA_THEME } from './magma';
import { MAJORA_COPY, MAJORA_THEME } from './majora';
import { monthTypeFor } from './monthType';
import { PETROVA_COPY, PETROVA_THEME } from './petrova';
import { THEME_QUOTES, sheetQuoteFor } from './sheetQuotes';
import { STARRY_COPY, STARRY_THEME } from './starry';
import { SEARCH_STATES } from './themeCopy';
import { THEME_SOUNDS } from './themeSound';
import { THEME_IDS } from './themes';
import { UNDERGROUND_COPY, UNDERGROUND_THEME } from './underground';
import { NIGHTS_COPY, NIGHTS_THEME } from './whiteNights';

const THEMED = [
  [PETROVA_THEME, PETROVA_COPY],
  [NIGHTS_THEME, NIGHTS_COPY],
  [UNDERGROUND_THEME, UNDERGROUND_COPY],
  [COFFEE_THEME, COFFEE_COPY],
  [FORCE_THEME, FORCE_COPY],
  [HORROR_THEME, HORROR_COPY],
  [BERSERK_THEME, BERSERK_COPY],
  [MAJORA_THEME, MAJORA_COPY],
  [MAGMA_THEME, MAGMA_COPY],
  [STARRY_THEME, STARRY_COPY],
  [ILLUSION_THEME, ILLUSION_COPY],
];

describe('textos dos temas de livros (Nickit, Mr. Rime, Chandelure e Eevee), de filmes (Serperior e Mimikyu), de mangá (Haxorus), de jogo (Darkrai), de futebol (Groudon), de quadro (Heracross) e de música (Zoroark)', () => {
  it('o personagem só fala em buscas que existem, nunca onde a dica ensina a usar', () => {
    SEARCH_STATES.forEach((key) => expect(STATES).toHaveProperty(key));
    ['favorites', 'history', 'teams', 'builds', 'networkError', 'notFound', 'pokedexSuggestion']
      .forEach((key) => expect(SEARCH_STATES.has(key), key).toBe(false));
  });

  it.each(THEMED)('%s: tem todos os textos, e os avisos dizem o que aconteceu, além da referência', (id, copy) => {
    expect(THEME_IDS).toContain(id);
    expect(copy.lines.length).toBeGreaterThanOrEqual(4);
    [copy.speaker, copy.networkError, copy.notFound.title, copy.notFound.description].forEach((text) => expect(text).toBeTruthy());
    // No Halloween a frase é só a do desejo; o coração do card já mostra que entrou nos favoritos.
    if (id === HORROR_THEME) expect(copy.favorite('Snom')).toBe('Desejo atendido: Snom está obcecado por você.');
    else expect(copy.favorite('Snom')).toMatch(/Snom.*favoritos/);
    expect(copy.joined('Snom', '2/6')).toContain('Snom entrou no time (2/6)');
    expect(copy.full(6)).toContain('time já tem 6 Pokémon');
    expect(copy.saved).toContain('Build salva');
  });

  it('Rocky conta em base 6: seis é 10', () => {
    expect(PETROVA_COPY.full(6)).toBe('O time já tem 6 Pokémon. Em eridiano, 10.');
  });

  it('só o café tem uma frase para o Histórico: a regra de quem dá para reencontrar', () => {
    expect(COFFEE_COPY.history).toBe('Só dá para voltar a quem já passou pelo café.');
    THEMED.filter(([id]) => id !== COFFEE_THEME).forEach(([id, copy]) => expect(copy.history, id).toBeUndefined());
  });

  it('no Groudon, o Kyogre é o rival: os avisos dele são outros, também na forma Primal', () => {
    expect(MAGMA_COPY.joined('Groudon', '1/6')).toBe('Groudon entrou no time (1/6). A camisa é vermelha.');
    ['Kyogre', 'Kyogre Primal'].forEach((name) => {
      expect(MAGMA_COPY.favorite(name)).toBe(`${name} nos favoritos? O Beira-Rio inteiro viu.`);
      expect(MAGMA_COPY.joined(name, '2/6')).toBe(`${name} entrou no time (2/6). Um gremista no vestiário.`);
    });
  });

  it.each([
    [PETROVA_THEME, 2, 'dark', 'Março Sombrio'],
    [NIGHTS_THEME, 10, 'ice', 'Novembro Gelado'],
    [UNDERGROUND_THEME, 7, 'ghost', 'Agosto Fantasma'],
    [COFFEE_THEME, 4, 'normal', 'Maio Normal'],
    [HORROR_THEME, 9, 'ghost', 'Outubro Fantasma'],
  ])('%s: o atalho do tipo do mês só vale no mês dele', (id, month, type, label) => {
    expect(monthTypeFor(id, new Date(2027, month, 1))).toMatchObject({ type, label });
    expect(monthTypeFor(id, new Date(2027, month + 1, 0))).toMatchObject({ type, label });
    expect(monthTypeFor(id, new Date(2027, month, 0))).toBeNull();
    expect(monthTypeFor(id, new Date(2027, month + 1, 1))).toBeNull();
    expect(monthTypeFor('smeargle', new Date(2027, month, 1))).toBeNull();
  });

  it('o Dia de Star Wars dura um dia: não tem tipo do mês', () => {
    expect(monthTypeFor(FORCE_THEME, new Date(2027, 4, 4))).toBeNull();
  });

  it('as falas da ficha são de Pokémon que existem; as da Taumoeba, que entregam a história, ficam de fora', () => {
    const index = readFileSync(new URL('../data/pokedex-index.json', import.meta.url), 'utf8');
    Object.entries(THEME_QUOTES).forEach(([id, quotes]) => Object.entries(quotes).forEach(([name, quote]) => {
      expect(index, `${id}: ${name}`).toMatch(new RegExp(`"${name}(-[a-z-]+)?"`));
      expect(typeof quote).toBe('string');
    }));
    ['solosis', 'duosion', 'reuniclus'].forEach((name) => expect(THEME_QUOTES[PETROVA_THEME]).not.toHaveProperty(name));
    expect(THEME_QUOTES[PETROVA_THEME].crustle).toContain('Amaze! Amaze! Amaze!');
    Object.keys(THEME_QUOTES).forEach((id) => expect(THEME_IDS).toContain(id));
  });

  it('no subsolo, quem tem fraqueza 4× e não tem fala própria ganha a conta; nos outros temas, não', () => {
    const own = sheetQuoteFor(UNDERGROUND_THEME, 'gengar', { number: 94, quadruple: true });
    expect(own).toBe(THEME_QUOTES[UNDERGROUND_THEME].gengar);
    const lines = [0, 1, 2].map((number) => sheetQuoteFor(UNDERGROUND_THEME, 'garchomp', { number, quadruple: true }));
    expect(new Set(lines).size).toBe(3);
    lines.forEach((line) => expect(line.toLowerCase()).toMatch(/dois,? vezes dois|duas vezes dois/));
    expect(sheetQuoteFor(UNDERGROUND_THEME, 'garchomp', { number: 445 })).toBeUndefined();
    expect(sheetQuoteFor(COFFEE_THEME, 'garchomp', { number: 445, quadruple: true })).toBeUndefined();
    expect(sheetQuoteFor('smeargle', 'garchomp', { number: 445, quadruple: true })).toBeUndefined();
  });

  it('a forma com fala própria usa a dela; sem uma, vale a da espécie', () => {
    const quotes = THEME_QUOTES[UNDERGROUND_THEME];
    expect(sheetQuoteFor(UNDERGROUND_THEME, 'chandelure', { form: 'chandelure-mega' })).toBe(quotes['chandelure-mega']);
    expect(sheetQuoteFor(UNDERGROUND_THEME, 'chandelure', { form: 'chandelure' })).toBe(quotes.chandelure);
    expect(sheetQuoteFor(UNDERGROUND_THEME, 'gengar', { form: 'gengar-mega' })).toBe(quotes.gengar);
    expect(sheetQuoteFor('smeargle', 'chandelure', { form: 'chandelure-mega' })).toBeUndefined();
  });

  it('no café, a Eevee e cada evolução dela têm fala', () => {
    ['eevee', 'vaporeon', 'jolteon', 'flareon', 'espeon', 'umbreon', 'leafeon', 'glaceon', 'sylveon']
      .forEach((name) => expect(THEME_QUOTES[COFFEE_THEME], name).toHaveProperty(name));
  });

  it.each([
    ['wailord', ['wailmer', 'wailord']],
    ['zoroark', ['zorua', 'zoroark']],
    ['maushold', ['tandemaus', 'maushold']],
    ['delibird', ['delibird', 'eiscue', 'iron-bundle']],
    ['scorbunny', ['scorbunny', 'raboot', 'cinderace']],
    ['alcremie', ['milcery', 'alcremie']],
  ])('no tema de data do %s, a linha dele tem fala', (id, names) => {
    names.forEach((name) => expect(sheetQuoteFor(id, name), name).toBeTruthy());
  });

  it('os sons são só de temas que existem', () => {
    Object.entries(THEME_SOUNDS).forEach(([id, { play, description }]) => {
      expect(THEME_IDS).toContain(id);
      expect(typeof play).toBe('function');
      expect(description).toContain('ao favoritar');
    });
  });
});
