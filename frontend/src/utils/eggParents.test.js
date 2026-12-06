import { describe, expect, it } from 'vitest';
import { eggMoveParents, knownBy, wayLabel } from './eggParents';

describe('knownBy', () => {
  it('junta os version groups do jogo e fica com o jeito mais direto', () => {
    const data = { 'sword-shield': [[1, 'e'], [2, 'm']], 'the-isle-of-armor': [[1, 20], [2, 't']], 'x-y': [[3, 5]] };
    const known = knownBy(data, ['sword-shield', 'the-isle-of-armor']);
    expect([...known]).toEqual([[1, 20], [2, 'm']]);
  });

  it('põe a evolução depois do nível 1', () => {
    expect(knownBy({ g: [[1, 0], [1, 1]] }, ['g']).get(1)).toBe(1);
    expect(knownBy({ g: [[1, 0], [1, 2]] }, ['g']).get(1)).toBe(0);
  });

  it('sem arquivo, ninguém', () => {
    expect(knownBy(null, ['g']).size).toBe(0);
  });
});

describe('eggMoveParents', () => {
  const entry = (id) => ({ id, name: `p${id}` });

  it('só os parceiros que conhecem o golpe, sem repetir, do nível à corrente de ovo', () => {
    const known = new Map([[1, 'e'], [2, 30], [3, 'm'], [5, 0], [6, 1]]);
    const parents = eggMoveParents([entry(1), entry(2), entry(3), entry(4), entry(2), entry(5), entry(6)], known);
    expect(parents.map((p) => [p.entry.id, p.way])).toEqual([[6, 1], [5, 0], [2, 30], [3, 'm'], [1, 'e']]);
  });
});

describe('wayLabel', () => {
  it('dá o rótulo de cada jeito', () => {
    expect(wayLabel(0).text).toBe('Evo.');
    expect(wayLabel(12).text).toBe('Nv. 12');
    expect(wayLabel('m').text).toBe('TM');
    expect(wayLabel('t').text).toBe('Tutor');
    expect(wayLabel('e').text).toBe('Ovo');
  });
});
