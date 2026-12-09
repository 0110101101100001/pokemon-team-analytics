import { describe, expect, it } from 'vitest';
import { blobIndex, blobStyle } from './blob';

describe('mancha do Pokémon', () => {
  it('é sempre a mesma para o mesmo id', () => {
    expect(blobStyle(25, 'electric')).toEqual(blobStyle(25, 'electric'));
    expect(blobStyle(10091, 'dark').clipPath).toBe(`url(#blob-${blobIndex(10091)})`);
  });

  it('não repete a forma em diagonal: ids vizinhos não seguem a ordem das formas', () => {
    const indexes = Array.from({ length: 48 }, (_, i) => blobIndex(i + 1));
    // Nenhum ciclo curto: a sequência de 8 em 8 não se repete (era o defeito de `hash % 12`).
    expect(indexes.slice(0, 8)).not.toEqual(indexes.slice(8, 16));
    // Em uma grade de 7 colunas, quase nenhum card repete a forma do vizinho de cima ou do lado.
    const repeats = indexes.filter((value, i) => value === indexes[i - 1] || value === indexes[i - 7]).length;
    expect(repeats).toBeLessThan(12);
    expect(new Set(indexes).size).toBe(12);
  });

  it('gira entre −12° e +12° e escala entre 0,94 e 1,04', () => {
    for (let id = 1; id <= 1025; id += 7) {
      const [, rotate, scale] = blobStyle(id).transform.match(/rotate\((-?\d+)deg\) scale\(([\d.]+)\)/);
      expect(Math.abs(Number(rotate))).toBeLessThanOrEqual(12);
      expect(Number(scale)).toBeGreaterThanOrEqual(0.94);
      expect(Number(scale)).toBeLessThanOrEqual(1.04);
    }
  });

  it('sem cor própria, usa a do tipo', () => {
    expect(blobStyle(999999, 'ghost')['--blob-dom']).toBe('var(--type-ghost)');
  });
});
