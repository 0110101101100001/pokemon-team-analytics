import { describe, expect, it } from 'vitest';
import { tidyEffectText } from './effectText';

describe('tidyEffectText', () => {
  it('escreve a porcentagem em número misto como decimal', () => {
    expect(tidyEffectText('Held: Increases the holder’s evasion by 1/9 (11 1/9%).'))
      .toBe('Held: Increases the holder’s evasion by 1/9 (11.1%).');
    expect(tidyEffectText('Restores 12 1/2% HP.')).toBe('Restores 12.5% HP.');
  });

  it('deixa o resto como está', () => {
    expect(tidyEffectText('Raises Attack by 1/2 of its max HP, 50% chance.')).toBe('Raises Attack by 1/2 of its max HP, 50% chance.');
    expect(tidyEffectText(null)).toBeNull();
  });
});
