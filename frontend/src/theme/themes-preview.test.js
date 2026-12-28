// A prévia de cada tema (Configurações → Aparência) mostra o próprio Pokémon: número (ou nenhum), tipos e sprite.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES, THEME_GROUPS, themeSpriteUrl } from './themes';

const TYPES = new Set([
  'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]);

describe.each(THEMES)('prévia do tema $id', (theme) => {
  it('tem o Pokémon do tema, com número (ou nenhum, fora da Pokédex) e tipos válidos', () => {
    const { number, types } = theme.pokemon;
    expect(number === null || (Number.isInteger(number) && number > 0)).toBe(true);
    expect(types.length).toBeGreaterThanOrEqual(1);
    expect(types.length).toBeLessThanOrEqual(2);
    types.forEach((type) => expect(TYPES.has(type), type).toBe(true));
  });

  it('tem o sprite da PokéAPI, e entra em um dos grupos do seletor', () => {
    expect(themeSpriteUrl(theme, 'https://cdn.exemplo')).toMatch(/^https:\/\/cdn\.exemplo\/pokemon\/(shiny\/)?\d+\.png$/);
    expect(THEME_GROUPS.map((group) => group.id)).toContain(theme.mode);
  });
});

it('cada tema mostra um Pokémon diferente', () => {
  const numbers = THEMES.map((theme) => theme.pokemon.number).filter((number) => number !== null);
  expect(new Set(numbers).size).toBe(numbers.length);
});

it('o seletor só tem os grupos Claros e Escuros, com os 17 temas divididos entre eles', () => {
  expect(THEME_GROUPS.map((group) => group.label)).toEqual(['Claros', 'Escuros']);
  const sizes = THEME_GROUPS.map((group) => THEMES.filter((theme) => theme.mode === group.id).length);
  expect(sizes).toEqual([8, 9]);
});

it('dezesseis temas têm fx; só o do Smeargle fica sem', () => {
  const special = THEMES.filter((theme) => theme.fx);
  expect(special.map((theme) => theme.id)).toEqual([
    'wailord', 'groudon', 'zoroark', 'chandelure', 'serperior', 'haxorus', 'heracross', 'darkrai', 'maushold', 'delibird',
    'scorbunny', 'alcremie', 'mimikyu', 'nickit', 'mr-rime', 'eevee',
  ]);
  expect(special.map((theme) => theme.fx)).toEqual([
    'verao', 'magma', 'ilusao', 'subsolo', 'forca', 'berserk', 'estrelada', 'tresdias', 'namorados', 'natal', 'pascoa',
    'junina', 'halloween', 'petrova', 'noites', 'cafe',
  ]);
  expect(THEMES).toHaveLength(17);
});

it('o número do card tem a classe que os temas pintam (Star Wars, dourado)', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  expect(read('./themes-personality.css')).toContain('.card-number');
  expect(read('../components/PokemonCard.jsx')).toMatch(/className="card-number /);
});
