import { describe, expect, it } from 'vitest';
import { isChunkLoadError } from './ErrorBoundary';

describe('isChunkLoadError', () => {
  it('reconhece o pacote de uma versão antiga nos navegadores', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Moves-abc.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
  });

  it('não confunde com outros erros', () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});
