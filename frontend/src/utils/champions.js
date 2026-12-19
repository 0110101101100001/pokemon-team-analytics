import { buildSmogonNameIndex } from './smogon';
import { baseSpecies, isMega } from '../services/championsMeta';
import { speedTiers } from './championsStats';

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

const titleCase = (slug) => slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('-');
const stoneLabel = (slug) => slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');

/** Mega Stone (nome do jogo, "Charizardite Y") → nome da Mega no Smogon ("Charizard-Mega-Y"), de megas.json. */
export const megaByStone = (megas) =>
  new Map(megas.filter((mega) => mega.stone).map((mega) => [stoneLabel(mega.stone), titleCase(mega.name)]));

/**
 * Linhas da tabela de uso, uma por espécie. Com snapshot do Pikalytics, ele manda (rank, letra, uso, win, brought,
 * lead e a variação contra o snapshot anterior); sem snapshot, vale o uso do Smogon com o win rate mensal do
 * Pikalytics. As Megas, que o Smogon conta à parte, entram na linha da espécie: o uso da espécie é a soma (a cláusula
 * de espécie impede as duas no mesmo time) e cada Mega com uso próprio vira uma sublinha. Sem linhas do Smogon, a
 * marca de Mega vem das builds do Pikalytics que levam a Mega Stone.
 */
export function usageBoard({ snapshot = [], previous = [], smogonRows = [], winRates = {}, builds = [], stones = new Map() }) {
  const megasOf = new Map();
  for (const row of smogonRows) {
    if (!isMega(row.name)) continue;
    const base = baseSpecies(row.name);
    megasOf.set(base, [...(megasOf.get(base) ?? []), { name: row.name, usage: row.usage_percent ?? 0 }]);
  }
  const stoneHolders = new Set(builds.filter((build) => stones.has(build.item)).map((build) => build.pokemon));

  if (snapshot.length) {
    const before = new Map(previous.map((row) => [row.pokemon, row]));
    return {
      source: 'pikalytics',
      rows: snapshot.map((row) => {
        const old = before.get(row.pokemon);
        const megas = (megasOf.get(row.pokemon) ?? []).sort((a, b) => b.usage - a.usage);
        return {
          name: row.pokemon, rank: row.rank, tier: row.tier_letter, usage: Number(row.usage_pct),
          win: num(row.win_rate_pct), brought: num(row.brought_pct), lead: num(row.lead_pct),
          delta: previous.length ? (old ? old.rank - row.rank : null) : undefined,
          previousTier: old?.tier_letter ?? null,
          megas, mega: megas.length > 0 || stoneHolders.has(row.pokemon),
        };
      }),
    };
  }

  const species = new Map();
  for (const row of smogonRows) {
    const base = baseSpecies(row.name);
    const entry = species.get(base) ?? { name: base, usage: 0 };
    entry.usage += row.usage_percent ?? 0;
    species.set(base, entry);
  }
  const rows = [...species.values()].sort((a, b) => b.usage - a.usage).map((entry, index) => {
    const megas = (megasOf.get(entry.name) ?? []).sort((a, b) => b.usage - a.usage);
    // O Pikalytics pode dar o nome da forma de onde a Mega sai ("Floette-Eternal" para Floette e Floette-Mega).
    const formRate = Object.keys(winRates).find((key) => key.startsWith(`${entry.name}-`));
    const win = winRates[entry.name] ?? megas.map((mega) => winRates[mega.name]).find((value) => value != null)
      ?? (formRate ? winRates[formRate] : null);
    return {
      name: entry.name, rank: index + 1, tier: null, usage: entry.usage, win, brought: null, lead: null,
      delta: undefined, previousTier: null, megas, mega: megas.length > 0,
    };
  });
  return { source: 'smogon', rows };
}

const num = (value) => (value == null ? null : Number(value));

/** Quem mais subiu e mais caiu no rank entre os dois últimos snapshots (os novos no ranking ficam de fora). */
export function trends(rows, count = 8) {
  const moved = rows.filter((row) => typeof row.delta === 'number' && row.delta !== 0);
  return {
    rising: moved.filter((row) => row.delta > 0).sort((a, b) => b.delta - a.delta || a.rank - b.rank).slice(0, count),
    falling: moved.filter((row) => row.delta < 0).sort((a, b) => a.delta - b.delta || a.rank - b.rank).slice(0, count),
  };
}

/** Pares mais frequentes nos times de torneio: % dos times listados com os dois. As Megas contam pela espécie. */
export function teamCores(teams, limit = 8) {
  const counts = new Map();
  for (const team of teams) {
    const names = [...new Set(team.pokemon.map((member) => baseSpecies(member.name)))].sort();
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const key = `${names[i]}|${names[j]}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key, count]) => ({ pokemon: key.split('|'), percent: (count / teams.length) * 100 }));
}

/**
 * Tabela de velocidade do roster. O roster já lista as Megas legais com o próprio nome ("Charizard-Mega-Y"); a
 * velocidade delas vem de megas.json e a das outras entradas, dos atributos base da grade. `baseStats`: { id da grade:
 * [6 atributos] }. `top`: espécies mais usadas, para o destaque (a Mega herda o da espécie).
 */
export function speedRows({ roster, entryOf, baseStats, megas = [], top = new Set() }) {
  const megaByName = new Map(megas.map((mega) => [titleCase(mega.name), mega]));
  const rows = [];
  for (const { pokemon } of roster) {
    const entry = entryOf(pokemon);
    const mega = isMega(pokemon) ? megaByName.get(pokemon) : null;
    const base = mega ? mega.stats[5] : !isMega(pokemon) && entry ? baseStats[entry.id]?.[5] : null;
    if (base == null) continue;
    const shown = mega && entry ? { ...entry, id: mega.id } : entry;
    rows.push({ name: pokemon, entry: shown, base, top: top.has(baseSpecies(pokemon)), ...speedTiers(base) });
  }
  return rows.sort((a, b) => b.positive - a.positive || a.name.localeCompare(b.name));
}
