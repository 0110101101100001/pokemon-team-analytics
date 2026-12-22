import { supabase } from './supabase';
import { readCached, writeCached } from './persistentCache';
import { fetchSmogonStats } from './smogonMeta';
import { toShowdownId } from '../utils/showdownNames';

// Pokémon Champions: leituras públicas direto ao Supabase, como as da Smogon. Os números de uso vêm das partidas do
// Showdown publicadas pelo Smogon (smogon_stats com game = 'champions'; o tier é o ID do formato), não do ranked do
// jogo. O roster legal vem do Showdown; os times de torneio e as builds, do Limitless; o tier list semanal e o win
// rate, do Pikalytics.

export const CHAMPIONS_SOURCE = 'Smogon/Showdown';
export const PIKALYTICS_SOURCE = 'Pikalytics';
export const LIMITLESS_SOURCE = 'Limitless';

const DAY_MS = 24 * 60 * 60 * 1000;
// Uma resposta vazia não é guardada: antes da importação o banco ainda não tem os dados, e guardar o vazio esconderia
// o Champions por um dia depois que eles chegassem.
const isEmptyList = (data) => (Array.isArray(data) ? data.length === 0 : Array.isArray(data?.rows) && data.rows.length === 0);

// Sem chave (a versão dos dados não pôde ser lida), busca direto, sem guardar.
async function cached(key, load, isEmpty = isEmptyList) {
  if (!key) return load();
  // v3: as colunas do tier list passaram a usage_percent, win_rate, brought_percent, lead_percent e tier_letter.
  const storageKey = `supabase:champions:v3:${key}`;
  const stored = await readCached(storageKey, DAY_MS);
  if (stored !== undefined) return stored;
  const data = await load();
  if (!isEmpty(data)) writeCached(storageKey, data);
  return data;
}

function memoize(load) {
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

async function rows(query) {
  const { data, error } = await query;
  if (error) throw new Error(`Erro ao buscar dados do Champions (${error.message})`);
  return data ?? [];
}

/** O formato tem algum dado de meta: uso do Smogon, tier list do Pikalytics ou times de torneio. */
export const hasMetaData = (format) => Boolean(format.data?.usageMonth || format.data?.snapshots || format.data?.teams);

// O mais novo antes; na mesma data, duplas (VGC) antes de simples.
const newestFirst = (a, b) => (b.start_date ?? '').localeCompare(a.start_date ?? '')
  || Number(b.mode === 'doubles') - Number(a.mode === 'doubles') || b.regulation.localeCompare(a.regulation);

async function latestUsageMonth(formatId) {
  const [latest] = await rows(supabase.from('smogon_stats').select('date_month').eq('tier', formatId)
    .order('date_month', { ascending: false }).limit(1));
  return latest ? latest.date_month.slice(0, 7) : null;
}

/**
 * Formatos com o que cada um tem de dados (`data`: mês do uso do Smogon, semanas do tier list, times de torneio e as
 * datas mais recentes). Os atuais vêm primeiro, os com dados antes e o mais novo antes; depois os encerrados. O
 * primeiro é o padrão de todas as telas. A lista não fica guardada no navegador: é pequena, e as datas dela entram na
 * chave do cache de cada formato, então uma importação nova vale na hora, sem esperar o cache vencer.
 */
export const fetchChampionsFormats = memoize(async () => {
  const [formats, snapshots, summaries] = await Promise.all([
    rows(supabase.from('champions_formats').select('*')),
    rows(supabase.from('champions_usage_snapshots').select('format_id, snapshot_date').eq('rank', 1)),
    rows(supabase.from('champions_team_summary').select('format_id, computed_at, teams:payload->teams')),
  ]);
  const months = await Promise.all(formats.map((format) => latestUsageMonth(format.id)));
  const withData = formats.map((format, index) => {
    const dates = snapshots.filter((row) => row.format_id === format.id).map((row) => row.snapshot_date).sort().reverse();
    const summary = summaries.find((row) => row.format_id === format.id);
    return {
      ...format,
      optionLabel: format.active ? `${format.label} (atual)` : format.label,
      data: {
        usageMonth: months[index],
        snapshots: dates.length,
        snapshotDate: dates[0] ?? null,
        teams: Number(summary?.teams) || 0,
        teamsAt: summary?.computed_at ?? null,
      },
    };
  });
  const current = withData.filter((format) => format.active)
    .sort((a, b) => Number(hasMetaData(b)) - Number(hasMetaData(a)) || newestFirst(a, b));
  return [...current, ...withData.filter((format) => !format.active).sort(newestFirst)];
});

/** O formato padrão: o atual mais novo que tem dados (a lista já vem nessa ordem). */
export const defaultFormat = (formats) => formats.find(hasMetaData) ?? formats[0] ?? null;

/** A regulation anterior do mesmo modo (VGC M-C para a VGC M-D), ou null. */
export const previousFormat = (formats, format) => formats
  .filter((row) => row.mode === format.mode && row.id !== format.id && (row.start_date ?? '') < (format.start_date ?? ''))
  .sort(newestFirst)[0] ?? null;

/** Datas dos dados do formato, para a chave do cache; null se a lista de formatos não carregou. */
async function dataVersion(formatId) {
  try {
    return (await fetchChampionsFormats()).find((format) => format.id === formatId)?.data ?? null;
  } catch {
    return null;
  }
}

/** Espécies legais do formato, no nome do Showdown ('Charizard'), com a marca de quem tem Mega. */
export const fetchChampionsRoster = memoize((formatId) => cached(`roster:${formatId}`, () =>
  rows(supabase.from('champions_roster').select('pokemon, mega_capable').eq('format_id', formatId).order('pokemon'))));

/** Linhas de uso do mês mais recente do formato, do mais ao menos usado. */
export const fetchChampionsUsage = memoize(async (formatId) => {
  const version = await dataVersion(formatId);
  return cached(version && `usage:${formatId}:${version.usageMonth}`, () => loadUsage(formatId));
});

async function loadUsage(formatId) {
  const [latest] = await rows(supabase.from('smogon_stats').select('date_month').eq('tier', formatId)
    .order('date_month', { ascending: false }).limit(1));
  if (!latest) return { date: null, rows: [] };
  const usage = await rows(supabase.from('smogon_stats')
    .select('name, usage_percent, raw_count, items, abilities, teammates, spreads')
    .eq('tier', formatId).eq('date_month', latest.date_month)
    .order('usage_percent', { ascending: false }));
  return { date: latest.date_month.slice(0, 7), rows: usage };
}

/** Win rate do Pikalytics no mês, por nome do Smogon; só os mais usados têm. */
export const fetchChampionsWinRates = memoize((key) => cached(`winrates:${key}`, async () => {
  const [formatId, date] = key.split('|');
  const data = await rows(supabase.from('champions_win_rates').select('pokemon, win_rate')
    .eq('format_id', formatId).eq('date_month', `${date}-01`));
  return Object.fromEntries(data.map((row) => [row.pokemon, Number(row.win_rate)]));
}));

/**
 * Times de torneio do Limitless no formato: o resumo semanal (arquétipos, pares, núcleos, destaques) e os 200 melhores
 * times da janela de 28 dias, na ordem do score, cada um com o torneio. Sem importação, { summary: null, teams: [] }.
 */
export const fetchChampionsTeams = memoize(async (formatId) => {
  const version = await dataVersion(formatId);
  return cached(version && `teams:${formatId}:${version.teamsAt}`, () => loadTeams(formatId), (data) => !data.summary);
});

async function loadTeams(formatId) {
  const [summary] = await rows(supabase.from('champions_team_summary').select('payload').eq('format_id', formatId));
  if (!summary) return { summary: null, teams: [] };
  const [teams, tournaments] = await Promise.all([
    rows(supabase.from('champions_teams').select('*').eq('format_id', formatId).not('top_rank', 'is', null)
      .order('top_rank')),
    rows(supabase.from('champions_tournaments').select('id, name, date, players, url').eq('format_id', formatId)),
  ]);
  const byId = new Map(tournaments.map((row) => [row.id, row]));
  return { summary: summary.payload, teams: teams.map((team) => ({ ...team, tournament: byId.get(team.tournament_id) ?? null })) };
}

/**
 * Os dois snapshots semanais mais recentes do Pikalytics no formato: { date, week, rows, previous: { date, rows } }.
 * Sem snapshot, { date: null, rows: [] }. As linhas vêm na ordem do rank.
 */
export const fetchChampionsSnapshots = memoize(async (formatId) => {
  const version = await dataVersion(formatId);
  return cached(version && `snapshots:${formatId}:${version.snapshotDate}`, () => loadSnapshots(formatId));
});

async function loadSnapshots(formatId) {
  const dates = await rows(supabase.from('champions_usage_snapshots').select('snapshot_date')
    .eq('format_id', formatId).eq('rank', 1).order('snapshot_date', { ascending: false }).limit(2));
  if (!dates.length) return { date: null, rows: [] };
  const snapshot = (date) => rows(supabase.from('champions_usage_snapshots')
    .select('pokemon, rank, tier_letter, usage_percent, win_rate, brought_percent, lead_percent, week_label')
    .eq('format_id', formatId).eq('snapshot_date', date).order('rank'));
  const [current, previous] = await Promise.all(dates.map((row) => snapshot(row.snapshot_date)));
  return {
    date: dates[0].snapshot_date,
    week: current[0]?.week_label ?? null,
    rows: current,
    previous: previous ? { date: dates[1].snapshot_date, rows: previous } : null,
  };
}

// O banco guarda as builds com 5+ times da janela de 28 dias, para a ficha ter builds de quase todo Pokémon usado; a
// aba Uso mostra só as com 30+, onde win rate e cobertura já dizem alguma coisa.
export const USAGE_MIN_TEAMS = 30;

/** Builds da aba Uso: as com 30+ times nos torneios do Limitless, das mais usadas para as menos. */
export const fetchChampionsBuilds = memoize(async (formatId) => {
  const version = await dataVersion(formatId);
  return cached(version && `builds:${formatId}:${version.teamsAt}`, () => rows(supabase.from('champions_builds')
    .select('*').eq('format_id', formatId).gte('teams', USAGE_MIN_TEAMS).order('teams', { ascending: false })));
});

/** Builds de uma espécie antes de megaevoluir (key "formato|espécie"), as Megas dela inclusive, das mais usadas. */
export const fetchSpeciesBuilds = memoize(async (key) => {
  const [formatId, species] = key.split('|');
  const version = await dataVersion(formatId);
  return cached(version && `species-builds:${key}:${version.teamsAt}`, () => rows(supabase.from('champions_builds')
    .select('*').eq('format_id', formatId).eq('species', species).order('teams', { ascending: false })));
});

/** Estatísticas de um Pokémon (nome do Smogon) no formato, no mês mais recente. */
export const fetchChampionsStats = (name, formatId, options) => fetchSmogonStats(name, formatId, options);

const MEGA = /^(.+?)-mega(?:-[a-z])?$/i;

/** 'Charizard-Mega-Y' → 'Charizard'. Megas contam à parte no Smogon; o roster lista a espécie base. */
export const baseSpecies = (name) => name.match(MEGA)?.[1] ?? name;
export const isMega = (name) => MEGA.test(name);

/** Conjunto de IDs do roster, para testar nomes da PokéAPI ('ninetales-alola') e do Smogon ('Ninetales-Alola'). */
export const rosterIds = (roster) => new Set(roster.map((row) => toShowdownId(row.pokemon)));
export const inRoster = (ids, name) => ids.has(toShowdownId(name)) || ids.has(toShowdownId(baseSpecies(name)));
