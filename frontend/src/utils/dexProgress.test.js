import { describe, expect, it } from 'vitest';
import { dexProgress } from './dexProgress';

const POOL = [
  { name: 'bulbasaur', generation: 1, isForm: false },
  { name: 'pikachu', generation: 1, isForm: false },
  { name: 'chikorita', generation: 2, isForm: false },
  { name: 'raichu-alola', generation: 7, isForm: true },
];

describe('progresso da dex', () => {
  it('separa espécies e formas e conta as espécies por geração, em ordem', () => {
    const progress = dexProgress(POOL, new Set(['pikachu', 'raichu-alola', 'chikorita']));
    expect(progress.species).toEqual({ done: 2, total: 3 });
    expect(progress.forms).toEqual({ done: 1, total: 1 });
    expect(progress.generations).toEqual([
      { generation: 1, done: 1, total: 2 },
      { generation: 2, done: 1, total: 1 },
    ]);
  });

  it('ignora nomes registrados que não estão na grade', () => {
    expect(dexProgress(POOL, new Set(['missingno'])).species.done).toBe(0);
  });
});
