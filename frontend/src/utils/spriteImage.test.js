import { describe, expect, it } from 'vitest';
import { removeEdgeWhite } from './spriteImage';

// Grade RGBA a partir de letras: W branco, K preto (o contorno), - transparente.
function grid(rows) {
  const width = rows[0].length;
  const data = new Uint8ClampedArray(width * rows.length * 4);
  rows.join('').split('').forEach((cell, index) => {
    const [r, g, b, a] = { W: [255, 255, 255, 255], K: [0, 0, 0, 255], '-': [0, 0, 0, 0] }[cell];
    data.set([r, g, b, a], index * 4);
  });
  return { data, width, height: rows.length };
}

const alphaMap = ({ data, width }) => {
  const rows = [];
  for (let index = 0; index < data.length / 4; index += 1) {
    if (index % width === 0) rows.push('');
    rows[rows.length - 1] += data[index * 4 + 3] ? '#' : '.';
  }
  return rows;
};

describe('fundo branco dos sprites antigos', () => {
  it('apaga o branco ligado à borda e mantém o branco dentro do contorno', () => {
    const image = grid([
      'WWWWW',
      'WKKKW',
      'WKWKW',
      'WKKKW',
      'WWWWW',
    ]);
    removeEdgeWhite(image.data, image.width, image.height);
    expect(alphaMap(image)).toEqual([
      '.....',
      '.###.',
      '.###.',
      '.###.',
      '.....',
    ]);
  });

  it('não mexe em uma imagem que já é transparente', () => {
    const image = grid(['--', '-K']);
    const before = [...image.data];
    removeEdgeWhite(image.data, image.width, image.height);
    expect([...image.data]).toEqual(before);
  });
});
