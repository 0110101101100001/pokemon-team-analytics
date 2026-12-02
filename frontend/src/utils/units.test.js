import { describe, expect, it } from 'vitest';
import { formatHeight, formatScaleBar, formatWeight } from './units';

describe('unidades', () => {
  it('metros e quilos', () => {
    expect(formatHeight(2)).toBe('2,0 m');
    expect(formatHeight(1.7, 'metric', 2)).toBe('1,70 m');
    expect(formatWeight(100)).toBe('100,0 kg');
    expect(formatScaleBar(0.5)).toBe('0,5 m');
    expect(formatScaleBar(20)).toBe('20 m');
  });

  it('pés, polegadas e libras', () => {
    expect(formatHeight(2, 'imperial')).toBe('6′07″');
    expect(formatHeight(0.4, 'imperial')).toBe('1′04″');
    expect(formatWeight(100, 'imperial')).toBe('220,5 lb');
    expect(formatScaleBar(0.5, 'imperial')).toBe('1,6 ft');
    expect(formatScaleBar(20, 'imperial')).toBe('66 ft');
  });
});
