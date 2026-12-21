/**
 * Entrada da Pokédex pelo nome da espécie. Algumas só existem com a forma ("aegislash" → "aegislash-shield"); a
 * primeira forma no índice é a padrão. Módulo à parte para a Pokédex usar sem carregar as tabelas de treinadores.
 */
export function resolveFormEntry(entryByName, slug) {
  const exact = entryByName.get(slug);
  if (exact) return exact;
  for (const [name, entry] of entryByName) {
    if (name.startsWith(`${slug}-`)) return entry;
  }
  return null;
}
