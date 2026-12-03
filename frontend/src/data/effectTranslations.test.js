import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ABILITY_LIST from './abilities.json';

const load = (name) => JSON.parse(readFileSync(new URL(`../../public/data/translations/${name}.pt.json`, import.meta.url), 'utf8'));

const FILES = ['abilities', 'moves', 'items', 'abilities-flavor', 'moves-flavor', 'items-flavor'];

describe('traduções dos efeitos e descrições (public/data/translations)', () => {
  it('cobre todas as habilidades da lista, no efeito e na descrição', () => {
    for (const name of ['abilities', 'abilities-flavor']) {
      const table = load(name);
      const missing = ABILITY_LIST.map(([slug]) => slug).filter((slug) => !table[slug]);
      expect(missing, name).toEqual([]);
    }
  });

  it('não deixa texto vazio nem marcador da PokéAPI', () => {
    for (const name of FILES) {
      for (const [slug, text] of Object.entries(load(name))) {
        expect(text.trim(), `${name}/${slug}`).not.toBe('');
        expect(text, `${name}/${slug}`).not.toMatch(/\$effect_chance|\[|\]\{/);
      }
    }
  });
});
