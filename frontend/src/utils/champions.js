import { buildSmogonNameIndex } from './smogon';
import { speedTiers } from './championsStats';
import { baseSpecies, isMega } from '../services/championsMeta';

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
 * Nome da Smogon → entrada da grade. Megas novas do Champions (sem forma na PokéAPI) caem na espécie base, para a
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

/** Mega Stone (nome do jogo, "Charizardite Y") → nome da Mega na Smogon ("Charizard-Mega-Y"), de megas.json. */
export const megaByStone = (megas) =>
  new Map(megas.filter((mega) => mega.stone).map((mega) => [stoneLabel(mega.stone), titleCase(mega.name)]));

/** Nome da Mega na Smogon ("Charizard-Mega-Y") → a Mega de megas.json (id do sprite e atributos). */
export const megasByName = (megas) => new Map(megas.map((mega) => [titleCase(mega.name), mega]));

/**
 * Tabela de velocidade do roster, da mais rápida para a mais lenta. O roster lista as Megas legais com o próprio nome
 * ("Charizard-Mega-Y"): a velocidade delas vem de megas.json; a das outras entradas, de `baseSpeedOf(id da grade)`.
 * `top`: espécies mais usadas, para o destaque (a Mega herda o da espécie).
 */
export function speedRows({ roster, entryOf, baseSpeedOf, megas = [], top = new Set() }) {
  const megaByName = megasByName(megas);
  const rows = [];
  for (const { pokemon } of roster) {
    const entry = entryOf(pokemon);
    const mega = isMega(pokemon) ? megaByName.get(pokemon) : null;
    const base = mega ? mega.stats[5] : !isMega(pokemon) && entry ? baseSpeedOf(entry.id) : null;
    if (base == null) continue;
    const shown = mega && entry ? { ...entry, id: mega.id } : entry;
    rows.push({ name: pokemon, entry: shown, base, top: top.has(baseSpecies(pokemon)), ...speedTiers(base) });
  }
  return rows.sort((a, b) => b.positive - a.positive || a.name.localeCompare(b.name));
}

/**
 * Linhas da tabela de uso, uma por espécie. Com snapshot do Pikalytics, ele manda (rank, letra, uso, win, brought,
 * lead e a variação contra o snapshot anterior); sem snapshot, vale o uso da Smogon com o win rate mensal do
 * Pikalytics. As Megas, que a Smogon conta à parte, entram na linha da espécie: o uso da espécie é a soma (a cláusula
 * de espécie impede as duas no mesmo time) e cada Mega com uso próprio vira uma sublinha, com o win rate dela. Sem
 * Megas na Smogon (uma regulation nova), cada Mega vem dos times de torneio do Limitless (`teamMegas`, do resumo
 * semanal): `share` é a parte dos times com o Pokémon que leva a Mega, porque o uso de outra fonte não se compara
 * com o da espécie. A marca de Mega também vem das builds de torneio que levam a Mega Stone.
 * `megaSource` diz de onde vieram as sublinhas.
 */
export function usageBoard({ snapshot = [], previous = [], smogonRows = [], winRates = {}, builds = [], teamMegas = [] }) {
  const megasOf = new Map();
  const addMega = (species, mega) => megasOf.set(species, [...(megasOf.get(species) ?? []), mega]);
  for (const row of smogonRows) {
    if (isMega(row.name)) addMega(baseSpecies(row.name), { name: row.name, usage: row.usage_percent ?? 0, win: winRates[row.name] ?? null });
  }
  const megaSource = megasOf.size ? 'smogon' : teamMegas.length ? 'limitless' : null;
  if (megaSource === 'limitless') {
    for (const mega of teamMegas) {
      const row = { name: mega.form, usage: mega.percent, share: mega.share ?? null, species: mega.species, win: mega.win_rate ?? null };
      addMega(baseSpecies(mega.form), row);
      // A Floette-Mega sai da Floette-Eternal: a linha da espécie pode ter qualquer um dos dois nomes.
      if (mega.species !== baseSpecies(mega.form)) addMega(mega.species, row);
    }
  }
  const stoneHolders = new Set(builds.filter((build) => build.mega).map((build) => build.species));

  if (snapshot.length) {
    const before = new Map(previous.map((row) => [row.pokemon, row]));
    return {
      source: 'pikalytics',
      megaSource,
      rows: snapshot.map((row) => {
        const old = before.get(row.pokemon);
        const megas = (megasOf.get(row.pokemon) ?? []).sort((a, b) => b.usage - a.usage);
        return {
          name: row.pokemon, rank: row.rank, tier: row.tier_letter, usage: Number(row.usage_percent),
          win: num(row.win_rate), brought: num(row.brought_percent), lead: num(row.lead_percent),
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
  return { source: 'smogon', megaSource, rows };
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

// A atualização semanal (champions-sync.yml) roda às terças, às 09:00 UTC.
const SYNC_WEEKDAY = 2;
const SYNC_HOUR_UTC = 9;

/** A próxima atualização semanal depois de `from`. */
export function nextSync(from = new Date()) {
  const next = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), SYNC_HOUR_UTC));
  next.setUTCDate(next.getUTCDate() + ((SYNC_WEEKDAY - next.getUTCDay() + 7) % 7));
  if (next <= from) next.setUTCDate(next.getUTCDate() + 7);
  return next;
}

/** "22/12". */
export const dayAndMonth = (date) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(date);

/** "terça, 22/12". */
export function weekdayAndDay(date) {
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(date).replace('-feira', '');
  return `${weekday}, ${dayAndMonth(date)}`;
}
