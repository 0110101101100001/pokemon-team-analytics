import { describe, expect, it } from 'vitest';
import { GMAX_FORMS, filterGmaxForms } from './gmaxForms';

describe('formas Gigantamax', () => {
  it('toda forma tem o seu golpe G-Max e um id de forma da PokéAPI', () => {
    expect(GMAX_FORMS).toHaveLength(34);
    for (const entry of GMAX_FORMS) {
      expect(entry.move, entry.name).not.toBeNull();
      expect(entry.id).toBeGreaterThanOrEqual(10195);
    }
    expect(new Set(GMAX_FORMS.map((entry) => entry.id)).size).toBe(34);
  });

  it('busca pela forma, pela base ou pelo golpe', () => {
    expect(filterGmaxForms(GMAX_FORMS, 'wildfire').map((entry) => entry.name)).toEqual(['charizard-gmax']);
    expect(filterGmaxForms(GMAX_FORMS, 'toxtricity')).toHaveLength(2);
    expect(filterGmaxForms(GMAX_FORMS, 'urshifu').map((entry) => entry.move.name)).toEqual(['G-Max One Blow', 'G-Max Rapid Flow']);
  });
});
