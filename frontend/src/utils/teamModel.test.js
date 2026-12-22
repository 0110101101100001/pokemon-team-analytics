import { describe, expect, it } from 'vitest';
import { modelNames, modelSuggestions } from './teamModel';

const entry = (id, name, types, species = name) => ({ id, name, species, types, isForm: false });
const tusk = entry(984, 'great-tusk', ['ground', 'fighting']);
const kingambit = entry(983, 'kingambit', ['dark', 'steel']);
const landorus = entry(645, 'landorus-incarnate', ['ground', 'flying'], 'landorus');
const charizard = entry(6, 'charizard', ['fire', 'flying']);
const pool = [tusk, kingambit, landorus, charizard];
const row = (name, changes) => ({ name, confidence_score: 0.5, usage_percent: 10, synergy_with: 'Kingambit', ...changes });

describe('modelNames', () => {
  it('usa os nomes da Smogon e deixa de fora quem não aparece nos dados', () => {
    expect(modelNames([landorus, tusk, charizard], ['Great Tusk', 'Landorus', 'Kingambit'])).toEqual(['Landorus', 'Great Tusk']);
  });

  it('com a Mega Stone, manda o nome da Mega, se ela tem uso próprio', () => {
    const holder = { ...charizard, set: { item: 'charizardite-y' } };
    expect(modelNames([holder], ['Charizard', 'Charizard-Mega-Y'])).toEqual(['Charizard-Mega-Y']);
    expect(modelNames([holder], ['Charizard'])).toEqual(['Charizard']);
    // Pedra de outra espécie é só um item.
    expect(modelNames([{ ...tusk, set: { item: 'charizardite-y' } }], ['Great Tusk', 'Charizard-Mega-Y'])).toEqual(['Great Tusk']);
  });
});

describe('modelSuggestions', () => {
  it('liga cada nome à entrada da pool, com a nota de 0 a 100, os motivos e só os tipos que o time não tem', () => {
    const response = { recommended: row('Landorus', { confidence_score: 0.876, usage_percent: 21.5 }), alternatives: [] };
    expect(modelSuggestions(response, [kingambit, tusk], pool, 5)).toEqual([
      { pokemon: landorus, score: 88, reasons: { usage: 21.5, core: 'Kingambit', newTypes: ['flying'] } },
    ]);
  });

  it('junta as Megas de uma espécie, pula quem já está no time ou fora da pool e corta no limite', () => {
    const names = ['Charizard-Mega-Y', 'Charizard-Mega-X', 'Kingambit', 'Heatran', 'Landorus', 'Great Tusk'];
    const [recommended, ...alternatives] = names.map((name) => row(name));
    const found = (limit) => modelSuggestions({ recommended, alternatives }, [kingambit], pool, limit).map(({ pokemon }) => pokemon.name);
    expect(found(5)).toEqual(['charizard', 'landorus-incarnate', 'great-tusk']);
    expect(found(2)).toEqual(['charizard', 'landorus-incarnate']);
  });

  it('sem recomendação, a lista vem vazia', () => {
    expect(modelSuggestions({ recommended: null, alternatives: [] }, [tusk], pool, 5)).toEqual([]);
  });
});
