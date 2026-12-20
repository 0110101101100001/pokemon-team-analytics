import { describe, expect, it } from 'vitest';
import { Generations } from '@smogon/calc';
import { abilityName, itemName, moveName, natureName, speciesName, toShowdownId, typeName } from './showdownNames';

const sv = Generations.get(9);
const champions = Generations.get(0);

describe('speciesName', () => {
  it.each([
    ['charizard-mega-y', 'Charizard-Mega-Y'],
    ['raichu-alola', 'Raichu-Alola'],
    ['ninetales-alola', 'Ninetales-Alola'],
    ['darmanitan-galar-standard', 'Darmanitan-Galar'],
    ['tauros-paldea-combat-breed', 'Tauros-Paldea-Combat'],
    ['tauros-paldea-aqua-breed', 'Tauros-Paldea-Aqua'],
    ['indeedee-female', 'Indeedee-F'],
    ['indeedee-male', 'Indeedee'],
    ['basculegion-female', 'Basculegion-F'],
    ['landorus-incarnate', 'Landorus'],
    ['landorus-therian', 'Landorus-Therian'],
    ['urshifu-rapid-strike', 'Urshifu-Rapid-Strike'],
    ['urshifu-single-strike', 'Urshifu'],
    ['ogerpon-wellspring-mask', 'Ogerpon-Wellspring'],
    ['ogerpon', 'Ogerpon'],
    ['necrozma-dusk', 'Necrozma-Dusk-Mane'],
    ['mr-mime-galar', 'Mr. Mime-Galar'],
    ['zygarde-50', 'Zygarde'],
    // O gen 9 da biblioteca não tem as formas Gigantamax: o G-Max entra pelo golpe.
    ['charizard-gmax', 'Charizard'],
    ['castform-sunny', 'Castform-Sunny'],
  ])('%s → %s', (slug, name) => {
    expect(speciesName(sv, slug)).toBe(name);
  });

  it('acha as Megas novas no Champions e devolve null para o que o formato não tem', () => {
    expect(speciesName(champions, 'raichu-mega-y')).toBe('Raichu-Mega-Y');
    expect(speciesName(champions, 'garchomp-mega-z')).toBe('Garchomp-Mega-Z');
    expect(speciesName(champions, 'floette-mega')).toBe('Floette-Mega');
    expect(speciesName(champions, 'necrozma')).toBeNull();
    expect(speciesName(sv, '')).toBeNull();
  });
});

describe('golpes, itens, habilidades, naturezas e tipos', () => {
  it('converte pelo ID do Showdown', () => {
    expect(moveName(sv, 'fake-out')).toBe('Fake Out');
    expect(moveName(sv, 'u-turn')).toBe('U-turn');
    expect(moveName(sv, 'kings-shield')).toBe("King's Shield");
    expect(moveName(sv, 'inferno-overdrive--special')).toBe('Inferno Overdrive');
    expect(moveName(sv, 'hidden-power', 'fire')).toBe('Hidden Power Fire');
    expect(itemName(sv, 'assault-vest')).toBe('Assault Vest');
    expect(itemName(sv, 'charizardite-y')).toBe('Charizardite Y');
    expect(itemName(sv, '')).toBeNull();
    expect(abilityName(sv, 'huge-power')).toBe('Huge Power');
    expect(abilityName(sv, 'as-one-glastrier')).toBe('As One (Glastrier)');
    expect(natureName(sv, 'adamant')).toBe('Adamant');
    expect(typeName('fire')).toBe('Fire');
    expect(typeName('stellar')).toBe('Stellar');
    expect(toShowdownId("Farfetch'd")).toBe('farfetchd');
  });
});
