// Respostas da PokéAPI guardadas no IndexedDB entre visitas. Os dados quase nunca mudam,
// então a segunda visita abre fichas, golpes e itens sem rede. Sem IndexedDB (aba anônima,
// armazenamento bloqueado), tudo segue funcionando só com a rede.

const DB_NAME = 'smearglepedia-cache';
// Versão do cache. Subir o número recria o banco no navegador (onupgradeneeded) e apaga todas as chaves antigas:
// é o jeito de tirar de circulação um dado guardado que ficou errado. v2: a lista da Liga com Legends: Z-A.
export const CACHE_VERSION = 2;
const STORE = 'pokeapi';
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

let dbRequest = null;

function openDb() {
  dbRequest ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, CACHE_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
        db.createObjectStore(STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbRequest;
}

function run(mode, action) {
  return openDb().then((db) => new Promise((resolve) => {
    if (!db) return resolve(undefined);
    try {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  }));
}

/** O JSON salvo para a URL, ou undefined se não houver, estiver vencido ou o IndexedDB falhar. */
export async function readCached(url, maxAgeMs = MAX_AGE_MS) {
  const entry = await run('readonly', (store) => store.get(url));
  if (!entry) return undefined;
  if (Date.now() - entry.savedAt > maxAgeMs) {
    run('readwrite', (store) => store.delete(url));
    return undefined;
  }
  return entry.data;
}

export function writeCached(url, data) {
  run('readwrite', (store) => store.put({ savedAt: Date.now(), data }, url));
}

/**
 * `load()` com o resultado guardado por `maxAgeMs` sob `key`. Uma falha não é guardada.
 * Para dados do Supabase que mudam pouco (treinadores, estatísticas mensais da Smogon).
 */
export async function withPersistentCache(key, maxAgeMs, load) {
  const stored = await readCached(key, maxAgeMs);
  if (stored !== undefined) return stored;
  const data = await load();
  writeCached(key, data);
  return data;
}

/**
 * Stale-while-revalidate: devolve na hora o que está guardado sob `key` e, em paralelo, busca de novo com `load()`.
 * O resultado novo é gravado e, se for diferente do guardado, entregue a `onUpdate`: o banco prevalece já nesta
 * visita. Sem nada guardado, espera a rede. Se a revalidação falhar, o guardado continua valendo.
 */
export async function staleWhileRevalidate(key, load, onUpdate) {
  const stored = await readCached(key, Infinity);
  const fresh = load().then((data) => {
    writeCached(key, data);
    return data;
  });
  if (stored === undefined) return fresh;
  fresh
    .then((data) => {
      if (JSON.stringify(data) !== JSON.stringify(stored)) onUpdate?.(data);
    })
    .catch((error) => console.warn(`Revalidação de ${key} falhou; mantendo o guardado:`, error));
  return stored;
}
