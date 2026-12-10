// Voltas inteiras antes de parar; o giro dura o mesmo com qualquer número de fatias.
const FULL_TURNS = 6;
// A seta para longe das bordas da fatia: o resultado nunca fica em cima da linha entre duas.
const EDGE_MARGIN = 0.15;

/** Inteiro uniforme em [0, n), pelo gerador criptográfico quando existe (sem o viés de Math.random * n). */
export function randomInt(n) {
  if (n <= 1) return 0;
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) return Math.floor(Math.random() * n);
  const limit = Math.floor(0x100000000 / n) * n;
  const buffer = new Uint32Array(1);
  do cryptoApi.getRandomValues(buffer); while (buffer[0] >= limit);
  return buffer[0] % n;
}

/**
 * Rotação final (graus, sentido horário) que leva a fatia `index` de `count` até a seta no topo, partindo de
 * `current`, com `turns` voltas inteiras antes. A fatia i ocupa [i, i + 1] × 360/count a partir do topo; `offset`
 * (0–1) é o ponto dentro dela.
 */
export function spinRotation(current, index, count, offset = 0.5, turns = FULL_TURNS) {
  const slice = 360 / count;
  const inside = EDGE_MARGIN + offset * (1 - 2 * EDGE_MARGIN);
  const target = (index + inside) * slice;
  const delta = (((-target - current) % 360) + 360) % 360;
  return current + turns * 360 + delta;
}

/** Índice da fatia sob a seta com a roda girada em `rotation` graus (o inverso de spinRotation). */
export function sliceAt(rotation, count) {
  const angle = (((-rotation) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(angle / (360 / count)));
}

/**
 * Entradas da Pokédex que aparecem no local (ids da PokéAPI). Sem as formas, uma forma comum vira a espécie; as
 * formas regionais ficam, porque são outro Pokémon no encontro (Rattata de Alola).
 */
export function locationEntries(entries, ids, { includeForms = false } = {}) {
  const wanted = new Set(ids);
  const speciesByNumber = new Map(entries.filter((entry) => !entry.isForm).map((entry) => [entry.number, entry]));
  const picked = new Map();
  for (const entry of entries) {
    if (!wanted.has(entry.id)) continue;
    const kept = includeForms || !entry.isForm || entry.region ? entry : speciesByNumber.get(entry.number);
    if (kept) picked.set(kept.id, kept);
  }
  return [...picked.values()];
}

/**
 * Os filtros da roleta sobre uma lista já recortada (nacional, regional ou de um local). Sem `includeForms`, só as
 * espécies; `keepRegion` mantém as formas regionais dessa região (a nativa do jogo) ou de todas (`true`).
 */
export function filterPool(list, { includeForms = false, keepRegion = null, generation = '', type = '', rarity = '', fossil = false } = {}) {
  const generationNumber = Number(generation);
  return list.filter((entry) =>
    (includeForms || !entry.isForm || (entry.region && (keepRegion === true || entry.region === keepRegion)))
    && (!generationNumber || entry.generation === generationNumber)
    && (!type || entry.types.includes(type))
    && (!rarity || (entry.rarity ?? 'common') === rarity)
    && (!fossil || entry.isFossil));
}

/** A lista com os escolhidos à mão no fim, sem repetir quem já estava. */
export function withChosen(pool, chosen) {
  if (!chosen.length) return pool;
  const ids = new Set(pool.map((entry) => entry.id));
  return [...pool, ...chosen.filter((entry) => !ids.has(entry.id))];
}
