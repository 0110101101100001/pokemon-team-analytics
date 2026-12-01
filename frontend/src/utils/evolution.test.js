import { describe, expect, it } from 'vitest';
import { applyRegionalLine, inferredRegion, layoutEvolutionChain } from './evolution';

const URL = 'https://pokeapi.co/api/v2';
const link = (name, id, evolvesTo = []) => ({ species: { name, url: `${URL}/pokemon-species/${id}/` }, evolves_to: evolvesTo });
const species = (generation, varieties = []) => ({
  generation: { name: `generation-${generation}` },
  varieties: varieties.map(([name, id]) => ({ pokemon: { name, url: `${URL}/pokemon/${id}/` } })),
});

// Meowth → Persian (base e Alola), Meowth de Galar → Perrserker.
const meowthChain = link('meowth', 52, [link('persian', 53), link('perrserker', 863)]);
const meowthSpecies = new Map([
  ['meowth', species('i', [['meowth', 52], ['meowth-alola', 10107], ['meowth-galar', 10161]])],
  ['persian', species('i', [['persian', 53], ['persian-alola', 10108]])],
  ['perrserker', species('viii', [['perrserker', 863]])],
]);

describe('linha regional pela espécie aberta', () => {
  const layout = layoutEvolutionChain(meowthChain);

  it('o Perrserker pertence à linha de Galar', () => {
    expect(inferredRegion(layout, meowthSpecies, 'perrserker')).toBe('galar');
  });

  it('Meowth e Persian não inferem região (a forma aberta decide)', () => {
    expect(inferredRegion(layout, meowthSpecies, 'meowth')).toBeNull();
    expect(inferredRegion(layout, meowthSpecies, 'persian')).toBeNull();
  });

  it('na linha de Galar o Perrserker fica em linha e sai do Meowth de Galar', () => {
    const { nodes } = applyRegionalLine(layout, meowthSpecies, 'galar');
    const byId = Object.fromEntries(nodes.map((node) => [node.id, node]));
    expect(byId.perrserker.outOfLine).toBe(false);
    expect(byId.persian.outOfLine).toBe(true);
    expect(byId.meowth.formName).toBe('meowth-galar');
  });

  it('não infere região quando o pai não tem variante da geração da espécie (Kleavor)', () => {
    const scyther = layoutEvolutionChain(link('scyther', 123, [link('scizor', 212), link('kleavor', 900)]));
    const byName = new Map([
      ['scyther', species('i', [['scyther', 123]])],
      ['scizor', species('ii', [['scizor', 212]])],
      ['kleavor', species('viii', [['kleavor', 900]])],
    ]);
    expect(inferredRegion(scyther, byName, 'kleavor')).toBeNull();
  });
});
