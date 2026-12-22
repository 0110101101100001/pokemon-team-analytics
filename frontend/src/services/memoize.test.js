import { describe, expect, it, vi } from 'vitest';
import { memoize } from './memoize';

describe('memoize', () => {
  it('busca uma vez por chave, mesmo com pedidos ao mesmo tempo', async () => {
    const load = vi.fn(async (key) => `dados de ${key}`);
    const fetchData = memoize(load);
    expect(await Promise.all([fetchData('ou'), fetchData('ou'), fetchData('uu')])).toEqual(['dados de ou', 'dados de ou', 'dados de uu']);
    expect(load.mock.calls).toEqual([['ou'], ['uu']]);
  });

  it('não guarda a falha: o pedido seguinte busca de novo', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('sem rede')).mockResolvedValue('dados');
    const fetchData = memoize(load);
    await expect(fetchData()).rejects.toThrow('sem rede');
    expect(await fetchData()).toBe('dados');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
