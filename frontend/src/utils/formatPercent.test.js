import { describe, expect, it } from 'vitest';
import { formatPercent } from './formatPercent';

describe('formatPercent', () => {
  it('usa vírgula decimal e casas fixas', () => {
    expect(formatPercent(5.6, 2)).toBe('5,60%');
    expect(formatPercent(19.73)).toBe('19,7%');
    expect(formatPercent(95, 0)).toBe('95%');
  });
});
