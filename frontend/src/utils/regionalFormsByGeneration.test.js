import { describe, expect, it } from 'vitest';
import { regionalFormsByGeneration } from './pokedex';

const species = (name, number, generation) => ({ name, number, generation, isForm: false, region: null });
const form = (name, number, generation, region = null) => ({ name, number, generation, isForm: true, region });

describe('regionalFormsByGeneration', () => {
  it('leva as formas regionais para o fim da geração da região; as outras formas ficam com a espécie', () => {
    const list = [
      species('rattata', 19, 1),
      form('rattata-alola', 19, 7, 'alola'),
      species('meowth', 52, 1),
      form('meowth-alola', 52, 7, 'alola'),
      form('meowth-galar', 52, 8, 'galar'),
      species('rotom', 479, 4),
      form('rotom-wash', 479, 4),
      species('rowlet', 722, 7),
      species('grookey', 810, 8),
    ];
    expect(regionalFormsByGeneration(list).map((p) => p.name)).toEqual([
      'rattata', 'meowth', 'rotom', 'rotom-wash', 'rowlet', 'rattata-alola', 'meowth-alola', 'grookey', 'meowth-galar',
    ]);
  });
});
