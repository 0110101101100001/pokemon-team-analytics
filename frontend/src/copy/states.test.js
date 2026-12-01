import { describe, expect, it } from 'vitest';
import { STATES, stateCopy } from './states';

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
