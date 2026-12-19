import { buildSmogonNameIndex } from './smogon';
import { baseSpecies } from '../services/championsMeta';

const PLACEHOLDER = /^(nothing|other)$/i;

/**
 * Uso estimado de cada item ou habilidade em % dos times: soma, em cada Pokémon, uso × percentual da escolha.
 * `rows`: linhas de uso do formato (usage_percent e o campo pedido, em %).
 */
export function weightedShares(rows, field, limit = 10) {
  const totals = new Map();
  for (const row of rows) {
    const usage = row.usage_percent ?? 0;
    for (const [name, percent] of Object.entries(row[field] ?? {})) {
      if (PLACEHOLDER.test(name)) continue;
      totals.set(name, (totals.get(name) ?? 0) + (usage * percent) / 100);
    }
  }
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, percent]) => ({ name, percent }));
}

/**
 * Pares mais frequentes (% de times com os dois): média das duas visões, uso de A × % dos times de A com B. Os
 * parceiros do Smogon só cobrem Pokémon do próprio formato.
 */
export function topCores(rows, limit = 10) {
  const names = new Set(rows.map((row) => row.name));
  const pairs = new Map();
  for (const row of rows) {
    for (const [mate, percent] of Object.entries(row.teammates ?? {})) {
      if (!names.has(mate) || mate === row.name) continue;
      const key = [row.name, mate].sort().join('|');
      const values = pairs.get(key) ?? [];
      values.push(((row.usage_percent ?? 0) * percent) / 100);
      pairs.set(key, values);
    }
  }
  return [...pairs]
    .map(([key, values]) => ({ pokemon: key.split('|'), percent: values.reduce((a, b) => a + b, 0) / values.length }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, limit);
}

/**
 * Nome do Smogon → entrada da grade. Megas novas do Champions (sem forma na PokéAPI) caem na espécie base, para a
 * ficha e o sprite ainda abrirem.
 */
export function entriesBySmogonName(entries, names) {
  const entryOf = new Map(entries.map((entry) => [entry.name, entry]));
  const byName = new Map();
  for (const [entryName, smogonName] of buildSmogonNameIndex(entries, [...names, ...names.map(baseSpecies)])) {
    if (!byName.has(smogonName)) byName.set(smogonName, entryOf.get(entryName));
  }
  return (name) => byName.get(name) ?? byName.get(baseSpecies(name)) ?? null;
}
