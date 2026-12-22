import {
  fetchChampionsBuilds, fetchChampionsFormats, fetchChampionsRoster, fetchChampionsSnapshots, fetchChampionsStats,
  fetchChampionsTeams, fetchChampionsUsage, fetchChampionsWinRates, fetchSpeciesBuilds,
} from '../services/championsMeta';

// Consultas do Pokémon Champions para o useQuery: duas telas com o mesmo formato dividem a mesma resposta.
const byFormat = (name, load) => (formatId) => ({
  queryKey: ['champions', name, formatId],
  queryFn: () => load(formatId),
  enabled: Boolean(formatId),
  retry: false,
});

export const championsFormatsQuery = { queryKey: ['champions', 'formats'], queryFn: () => fetchChampionsFormats(), retry: false };
export const championsRosterQuery = byFormat('roster', fetchChampionsRoster);
export const championsUsageQuery = byFormat('usage', fetchChampionsUsage);
export const championsSnapshotsQuery = byFormat('snapshots', fetchChampionsSnapshots);
export const championsTeamsQuery = byFormat('teams', fetchChampionsTeams);
export const championsBuildsQuery = byFormat('builds', fetchChampionsBuilds);

/** Win rate no mês do uso mais recente; {} se o formato ainda não tem uso. */
export const championsWinRatesQuery = byFormat('win-rates', async (formatId) => {
  const { date } = await fetchChampionsUsage(formatId);
  return date ? fetchChampionsWinRates(`${formatId}|${date}`) : {};
});

/** Builds de torneio de uma espécie (nome do roster), Megas inclusive. */
export const championsSpeciesBuildsQuery = (formatId, species) => ({
  queryKey: ['champions', 'species-builds', formatId, species],
  queryFn: () => fetchSpeciesBuilds(`${formatId}|${species}`),
  enabled: Boolean(formatId && species),
  retry: false,
});

/** Uso detalhado de um Pokémon (nome do Smogon), no mês mais recente. */
export const championsStatsQuery = (formatId, name) => ({
  queryKey: ['champions', 'stats', formatId, name],
  queryFn: ({ signal }) => fetchChampionsStats(name, formatId, { signal }),
  retry: false,
});
