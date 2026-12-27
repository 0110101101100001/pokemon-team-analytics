/*
  Auditoria de contraste por tokens (npm run audit:contrast; também roda no npm test e no CI). Cobre o que a auditoria
  na página (scripts/contrast-audit) mediu e corrigiu: chips de tipo (18 tipos × temas), barra de gerações, campos e
  controles da toolbar e do header, atalho "/", foco, chips de coleção, legenda e gênero.
  Texto ≥ 4,5:1; texto grande, indicadores e controles ≥ 3:1. Um valor CSS pode ser token, var() ou color-mix().
*/
import { describe, expect, it } from 'vitest';
import { THEME_IDS } from './themes';
import { contrast, paletteOf, ratioOf, resolve, typeColorsOf } from './contrastTokens';

const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];
// Tipos claros, que ganham o fio --chip-edge-pale (index.css, .type-chip:is(...)).
const PALE_TYPES = new Set(['electric', 'ice']);

// Na toolbar clara (lg+) os controles leem os tokens do header redefinidos para a superfície (.header-tools).
const toolbar = (palette) => ({ ...palette, 'header-ink': palette.ink });

// [nome, cor, fundo, mínimo, paleta (opcional: transforma a paleta do tema)]
const PAIRS = [
  // Barra de gerações: segmentos e rótulos sobre o fundo da barra.
  ['segmento inativo da barra', 'var(--bar-segment)', 'var(--bar-bg)', 3],
  ['segmento já passado da barra', 'var(--bar-segment-past)', 'var(--bar-bg)', 3],
  ['segmento ativo da barra', 'var(--accent)', 'var(--bar-bg)', 3],
  ['rótulo inativo da barra', 'var(--ink-soft)', 'var(--bar-bg)', 4.5],
  // Campos, selects e botões da toolbar (lg+) e do header (celular e tablet).
  ['borda do campo na toolbar', 'var(--field-border)', 'var(--surface)', 3, toolbar],
  ['borda do botão na toolbar', 'var(--control-border)', 'var(--surface)', 3, toolbar],
  ['placeholder na toolbar', 'var(--muted)', 'var(--surface)', 4.5],
  ['texto do atalho "/" na toolbar', 'var(--kbd-text)', 'var(--surface)', 4.5, toolbar],
  ['borda do atalho "/" na toolbar', 'var(--kbd-border)', 'var(--surface)', 3, toolbar],
  ['borda do campo no header', 'var(--field-border)', 'var(--header)', 3],
  ['borda do botão no header', 'var(--control-border)', 'var(--header)', 3],
  ['texto do atalho "/" no header', 'var(--kbd-text)', 'var(--header)', 4.5],
  ['borda do atalho "/" no header', 'var(--kbd-border)', 'var(--header)', 3],
  // Foco: anel de 2px no --focus sobre a página, os cards e o papel do header.
  ['anel de foco na página', 'var(--focus)', 'var(--bg)', 3],
  ['anel de foco nos cards', 'var(--focus)', 'var(--surface)', 3],
  // No header o foco usa a cor do texto do header: o acento chega a ser a própria cor do header (Serperior).
  ['anel de foco no header', 'var(--header-ink)', 'var(--header)', 3],
  // Chips Todos / Favoritos / Histórico.
  ['borda do chip de coleção', 'var(--border-strong)', 'var(--bg)', 3],
  ['texto do chip de coleção', 'var(--ink-soft)', 'var(--bg)', 4.5],
  ['borda do chip de coleção ativo', 'var(--accent-text)', 'var(--bg)', 3],
  // Contadores, legenda e o ponto da Smogon.
  ['contador e legenda', 'var(--muted)', 'var(--bg)', 4.5],
  ['ponto da Smogon', 'var(--smogon)', 'var(--surface)', 3],
  // Proporção de gênero na ficha.
  ['♂ na ficha', 'var(--gender-male)', 'var(--surface)', 4.5],
  ['♀ na ficha', 'var(--gender-female)', 'var(--surface)', 4.5],
  ['♂ na ficha (fundo do card)', 'var(--gender-male)', 'var(--surface-2)', 4.5],
  ['♀ na ficha (fundo do card)', 'var(--gender-female)', 'var(--surface-2)', 4.5],
  // Carimbo do cabeçalho das abas ("Toque em um card…").
  ['carimbo do cabeçalho', 'var(--secondary-text)', 'var(--bg)', 4.5],
];

// Os temas com bloco próprio em type-colors.css trazem o conjunto inteiro de cores de tipo (styles/type-colors.css): nenhum dos 18 pode faltar.
it.each(['serperior', 'pikachu', 'heracross', 'maushold', 'delibird', 'scorbunny', 'alcremie', 'trevenant-shiny', 'nickit', 'mr-rime'])('%s tem os 18 tipos em type-colors.css', (id) => {
  const tokens = typeColorsOf(id);
  for (const type of TYPES) {
    expect(tokens[`type-${type}`], `${id}: --type-${type}`).toMatch(/^#[0-9a-f]{6}$/i);
    expect(tokens[`type-${type}-text`], `${id}: --type-${type}-text`).toMatch(/^#[0-9a-f]{6}$/i);
  }
});

describe.each(THEME_IDS)('%s', (id) => {
  const palette = paletteOf(id);

  it.each(PAIRS)('%s', (name, color, background, min, transform = (p) => p) => {
    const ratio = ratioOf(color, background, transform(palette));
    expect(Number(ratio.toFixed(2)), `${id}: ${name} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  });

  it.each(TYPES)('chip de tipo %s: texto ≥ 4,5 e contorno ou fundo ≥ 3 com a superfície', (type) => {
    const fill = resolve(`var(--type-${type})`, palette);
    const text = contrast(resolve(`var(--type-${type}-text)`, palette), fill);
    expect(Number(text.toFixed(2)), `${id}: texto do chip ${type} = ${text.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);

    const surface = 'var(--surface)';
    const edge = PALE_TYPES.has(type) ? 'var(--chip-edge-pale, var(--chip-edge))' : 'var(--chip-edge)';
    const outline = Math.max(ratioOf(`var(--type-${type})`, surface, palette), ratioOf(edge, surface, palette));
    expect(Number(outline.toFixed(2)), `${id}: contorno do chip ${type} = ${outline.toFixed(2)}`).toBeGreaterThanOrEqual(3);
  });
});
