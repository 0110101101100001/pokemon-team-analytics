import { afterEach, describe, expect, it } from 'vitest';
import { typeAbbreviation, typeLabel } from './labels';
import { getTypeLanguage, setTypeLanguage } from './typeLanguage';

describe('idioma dos nomes dos tipos', () => {
  afterEach(() => setTypeLanguage('pt'));

  it('começa em português, e uma escolha fora da lista volta a ele', () => {
    expect(getTypeLanguage()).toBe('pt');
    setTypeLanguage('en');
    expect(getTypeLanguage()).toBe('en');
    setTypeLanguage('<script>');
    expect(getTypeLanguage()).toBe('pt');
  });

  it('português', () => {
    expect(typeLabel('fire', 'pt')).toBe('Fogo');
    expect(typeAbbreviation('water', 'pt')).toBe('ÁGU');
  });

  it('em inglês usa o nome do slug', () => {
    expect(typeLabel('fire', 'en')).toBe('Fire');
    expect(typeLabel('fighting', 'en')).toBe('Fighting');
    expect(typeAbbreviation('water', 'en')).toBe('WAT');
  });
});
