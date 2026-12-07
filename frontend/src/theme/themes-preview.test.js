// A prévia de cada tema (Configurações → Aparência) mostra o próprio Pokémon: número (ou nenhum), tipos e sprite.
import { describe, expect, it } from 'vitest';
import { THEMES, THEME_GROUPS, themeSpriteSources } from './themes';

const TYPES = new Set([
  'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]);

describe.each(THEMES)('prévia do tema $id', (theme) => {
  it('tem o Pokémon do tema, com número (ou nenhum, fora da Pokédex) e tipos válidos', () => {
    const { number, types } = theme.pokemon;
    expect(number === null || (Number.isInteger(number) && number > 0)).toBe(true);
    expect(types.length).toBeGreaterThanOrEqual(1);
    // Só os três iniciais de Ventos e Ondas (uma imagem com os três) passam de dois tipos: um por Pokémon.
    expect(types.length).toBeLessThanOrEqual(theme.id === 'ventos-ondas' ? 3 : 2);
    types.forEach((type) => expect(TYPES.has(type), type).toBe(true));
  });

  it('tem sprite em um dos formatos aceitos, com modo claro ou escuro e grupo conhecido', () => {
    const { srcs } = themeSpriteSources(theme, 'https://cdn.exemplo');
    expect(srcs.length).toBeGreaterThanOrEqual(1);
    srcs.forEach((src) => expect(src).toMatch(/^(https:\/\/cdn\.exemplo\/pokemon\/(shiny\/)?\d+\.png|\/sprites\/temas\/[a-z-]+\.png)$/));
    expect(['light', 'dark']).toContain(theme.mode);
    expect(THEME_GROUPS.map((group) => group.id)).toContain(theme.group);
  });
});

it('cada tema mostra um Pokémon diferente', () => {
  const numbers = THEMES.map((theme) => theme.pokemon.number).filter((number) => number !== null);
  expect(new Set(numbers).size).toBe(numbers.length);
});

it('os três especiais ficam só no grupo Especiais, com fx; os outros 16 ficam sem fx', () => {
  const special = THEMES.filter((theme) => theme.group === 'especial');
  expect(special.map((theme) => theme.id)).toEqual(['delibird', 'scorbunny', 'ventos-ondas']);
  expect(special.map((theme) => theme.fx)).toEqual(['natal', 'pascoa', 'ondas']);
  expect(THEMES.filter((theme) => theme.group !== 'especial').every((theme) => !theme.fx)).toBe(true);
  expect(THEMES).toHaveLength(19);
});
