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

  it('tem o sprite da PokéAPI, com modo claro ou escuro e grupo conhecido', () => {
    expect(themeSpriteUrl(theme, 'https://cdn.exemplo')).toMatch(/^https:\/\/cdn\.exemplo\/pokemon\/(shiny\/)?\d+\.png$/);
    expect(['light', 'dark']).toContain(theme.mode);
    expect(THEME_GROUPS.map((group) => group.id)).toContain(theme.group);
  });
});

it('cada tema mostra um Pokémon diferente', () => {
  const numbers = THEMES.map((theme) => theme.pokemon.number).filter((number) => number !== null);
  expect(new Set(numbers).size).toBe(numbers.length);
});

it('os dezesseis especiais ficam só no grupo Especiais, com fx; os outros 5 ficam sem fx', () => {
  const special = THEMES.filter((theme) => theme.group === 'especial');
  expect(special.map((theme) => theme.id)).toEqual([
    'wailord', 'groudon', 'zoroark', 'chandelure', 'serperior', 'haxorus', 'heracross', 'darkrai', 'maushold', 'delibird',
    'scorbunny', 'alcremie', 'mimikyu', 'nickit', 'mr-rime', 'eevee',
  ]);
  expect(special.map((theme) => theme.fx)).toEqual([
    'verao', 'magma', 'ilusao', 'subsolo', 'forca', 'berserk', 'estrelada', 'tresdias', 'namorados', 'natal', 'pascoa',
    'junina', 'halloween', 'petrova', 'noites', 'cafe',
  ]);
  expect(THEMES.filter((theme) => theme.group !== 'especial').every((theme) => !theme.fx)).toBe(true);
  expect(THEMES).toHaveLength(21);
});

it('o número do card tem a classe que os temas pintam (Star Wars, dourado)', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  expect(read('./themes-personality.css')).toContain('.card-number');
  expect(read('../components/PokemonCard.jsx')).toMatch(/className="card-number /);
});
