/** `load(key)` uma vez por chave durante a visita: guarda a promessa, e uma falha não fica guardada. */
export function memoize(load) {
  const cache = new Map();
  return (key = '') => {
    if (!cache.has(key)) {
      cache.set(key, load(key).catch((error) => {
        cache.delete(key);
        throw error;
      }));
    }
    return cache.get(key);
  };
}
