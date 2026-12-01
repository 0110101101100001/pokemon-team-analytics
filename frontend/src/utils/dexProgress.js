/**
 * Progresso da dex da conta sobre as entradas da grade: espécies e formas separadas (a living dex costuma contar
 * só as espécies) e as espécies por geração. Nomes registrados que não estão mais na grade não contam.
 */
export function dexProgress(pool, registered) {
  const species = { done: 0, total: 0 };
  const forms = { done: 0, total: 0 };
  const byGeneration = new Map();
  for (const entry of pool) {
    const done = registered.has(entry.name) ? 1 : 0;
    const bucket = entry.isForm ? forms : species;
    bucket.total += 1;
    bucket.done += done;
    if (entry.isForm) continue;
    const generation = byGeneration.get(entry.generation) ?? { generation: entry.generation, done: 0, total: 0 };
    generation.total += 1;
    generation.done += done;
    byGeneration.set(entry.generation, generation);
  }
  const generations = [...byGeneration.values()].sort((a, b) => a.generation - b.generation);
  return { species, forms, generations };
}
