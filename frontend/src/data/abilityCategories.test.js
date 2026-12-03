import { describe, expect, it } from 'vitest';
import ABILITY_LIST from './abilities.json';
import { CATEGORIES_BY_ABILITY } from './abilityCategories';

describe('ABILITY_CATEGORIES', () => {
  it('só usa habilidades que existem em abilities.json', () => {
    const known = new Set(ABILITY_LIST.map(([slug]) => slug));
    expect([...CATEGORIES_BY_ABILITY.keys()].filter((slug) => !known.has(slug))).toEqual([]);
  });
});
