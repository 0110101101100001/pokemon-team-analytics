import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import firstChildSpacing from '../postcss-first-child.js';

// Regras que fazem o Chrome recalcular o estilo da página inteira a cada linha da grade que entra ou sai.
describe('custo de estilo da grade virtualizada', () => {
  it('troca o ~ dos space-* e divide-* do Tailwind por :not(:first-child)', async () => {
    const css = '.space-y-2 > :not([hidden]) ~ :not([hidden]) { margin-top: 1px }';
    const { css: out } = await postcss([firstChildSpacing]).process(css, { from: undefined });
    expect(out).toContain('.space-y-2 > :not(:first-child):not([hidden])');
  });

  it('nenhuma regra com :has() no index.css tem alvo universal', () => {
    const root = postcss.parse(readFileSync(new URL('./index.css', import.meta.url), 'utf8'));
    const universal = [];
    root.walkRules((rule) => {
      if (rule.selector.includes(':has(') && /(^|[\s>~+])\*/.test(rule.selector)) universal.push(rule.selector);
    });
    expect(universal).toEqual([]);
  });
});
