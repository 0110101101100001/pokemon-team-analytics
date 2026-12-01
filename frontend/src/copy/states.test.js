import { describe, expect, it } from 'vitest';
import { STATES, stateCopy } from './states';
import { stampRotation } from '../components/RubberStamp';

describe('textos dos estados', () => {
  it('todo estado tem título e descrição curtos', () => {
    for (const [key, copy] of Object.entries(STATES)) {
      expect(copy.title, key).toBeTruthy();
      expect(copy.title.length, key).toBeLessThanOrEqual(40);
      expect(copy.description.length, key).toBeLessThanOrEqual(100);
    }
  });

  it('preenche a sugestão da busca', () => {
    expect(stateCopy('pokedexSuggestion', { sugestao: 'Pikachu' }).description).toBe('Quis dizer Pikachu?');
  });

  it('chave desconhecida cai no erro de rede', () => {
    expect(stateCopy('nada').title).toBe(STATES.networkError.title);
  });
});

describe('giro do carimbo', () => {
  it('fica entre −5° e +5° e é sempre o mesmo para o mesmo id', () => {
    for (let id = 1; id <= 1025; id += 1) {
      expect(Math.abs(stampRotation(id))).toBeLessThanOrEqual(5);
    }
    expect(stampRotation(491)).toBe(stampRotation(491));
    expect(new Set(Array.from({ length: 40 }, (_, i) => stampRotation(i + 1))).size).toBeGreaterThan(5);
  });
});
