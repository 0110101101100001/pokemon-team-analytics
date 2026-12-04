import { afterEach, describe, expect, it } from 'vitest';
import { typeAbbreviation, typeLabel } from './labels';
import { getTypeLanguage, setTypeLanguage } from './typeLanguage';

describe('idioma dos nomes dos tipos', () => {
  afterEach(() => setTypeLanguage('pt'));

  it('começa em português', () => {
    expect(getTypeLanguage()).toBe('pt');
    expect(typeLabel('fire')).toBe('Fogo');
    expect(typeAbbreviation('water')).toBe('ÁGU');
  });

  it('em inglês usa o nome do slug', () => {
    setTypeLanguage('en');
    expect(typeLabel('fire')).toBe('Fire');
    expect(typeLabel('fighting')).toBe('Fighting');
    expect(typeAbbreviation('water')).toBe('WAT');
  });

  it('o idioma pode vir de fora (dependência de useMemo)', () => {
    expect(typeLabel('grass', 'en')).toBe('Grass');
    expect(typeLabel('grass', 'pt')).toBe('Planta');
  });
});
