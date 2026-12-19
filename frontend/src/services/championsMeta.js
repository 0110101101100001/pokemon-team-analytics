import { supabase } from './supabase';
import { readCached, writeCached } from './persistentCache';
import { fetchSmogonStats } from './smogonMeta';

// Pokémon Champions: leituras públicas direto ao Supabase, como as da Smogon. Os números de uso vêm das partidas do
// Showdown publicadas pelo Smogon (smogon_stats com game = 'champions'; o tier é o ID do formato), não do ranked do
// jogo. O roster legal vem do Showdown e os times de torneio e o win rate, do Pikalytics.

export const CHAMPIONS_SOURCE = 'Smogon/Showdown';

const DAY_MS = 24 * 60 * 60 * 1000;
// Uma resposta vazia não é guardada: antes da importação mensal (ou entre a migration e ela) o banco ainda não tem
// os dados, e guardar o vazio esconderia o Champions por um dia depois que eles chegassem. v2 descarta os vazios da v1.
const isEmpty = (data) => (Array.isArray(data) ? data.length === 0 : Array.isArray(data?.rows) && data.rows.length === 0);

async function cached(key, load) {
  const storageKey = `supabase:champions:v2:${key}`;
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

const MODE_LABEL = { doubles: 'duplas', singles: 'simples' };

/** Formatos com dados: os ativos primeiro, duplas (VGC) antes de simples, a regulation mais nova antes. */
export const fetchChampionsFormats = memoize(() => cached('formats', async () => {
  const formats = await rows(supabase.from('champions_formats').select('*'));
  return formats
    .sort((a, b) => b.regulation.localeCompare(a.regulation))
    .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.mode === 'doubles') - Number(a.mode === 'doubles'))
    .map((format) => ({ ...format, optionLabel: `${format.label} (${MODE_LABEL[format.mode]})` }));
}));

/** O formato padrão: o VGC ativo, ou o primeiro com dados. */
export const defaultFormat = (formats) => formats[0] ?? null;

/** Espécies legais do formato, no nome do Showdown ('Charizard'), com a marca de quem tem Mega. */
export const fetchChampionsRoster = memoize((formatId) => cached(`roster:${formatId}`, () =>
  rows(supabase.from('champions_roster').select('pokemon, mega_capable').eq('format_id', formatId).order('pokemon'))));

/** Linhas de uso do mês mais recente do formato, do mais ao menos usado. */
export const fetchChampionsUsage = memoize((formatId) => cached(`usage:${formatId}`, async () => {
  const [latest] = await rows(supabase.from('smogon_stats').select('date_month').eq('tier', formatId)
    .order('date_month', { ascending: false }).limit(1));
  if (!latest) return { date: null, rows: [] };
  const usage = await rows(supabase.from('smogon_stats')
    .select('name, usage_percent, raw_count, items, abilities, teammates, spreads')
    .eq('tier', formatId).eq('date_month', latest.date_month)
    .order('usage_percent', { ascending: false }));
  return { date: latest.date_month.slice(0, 7), rows: usage };
}));

/** Win rate do Pikalytics no mês, por nome do Smogon; só os mais usados têm. */
export const fetchChampionsWinRates = memoize((key) => cached(`winrates:${key}`, async () => {
  const [formatId, date] = key.split('|');
  const data = await rows(supabase.from('champions_win_rates').select('pokemon, win_rate')
    .eq('format_id', formatId).eq('date_month', `${date}-01`));
  return Object.fromEntries(data.map((row) => [row.pokemon, Number(row.win_rate)]));
}));

/** Times de torneio mais recentes do formato. */
export const fetchChampionsTeams = memoize((formatId) => cached(`teams:${formatId}`, () =>
  rows(supabase.from('champions_teams').select('*').eq('format_id', formatId)
    .order('date', { ascending: false, nullsFirst: false }).limit(30))));

/** Estatísticas de um Pokémon (nome do Smogon) no formato, no mês mais recente. */
export const fetchChampionsStats = (name, formatId, options) => fetchSmogonStats(name, formatId, options);

const toId = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const MEGA = /^(.+?)-mega(?:-[a-z])?$/i;

/** 'Charizard-Mega-Y' → 'Charizard'. Megas contam à parte no Smogon; o roster lista a espécie base. */
export const baseSpecies = (name) => name.match(MEGA)?.[1] ?? name;
export const isMega = (name) => MEGA.test(name);

/** Conjunto de IDs do roster, para testar nomes da PokéAPI ('ninetales-alola') e do Smogon ('Ninetales-Alola'). */
export const rosterIds = (roster) => new Set(roster.map((row) => toId(row.pokemon)));
export const inRoster = (ids, name) => ids.has(toId(name)) || ids.has(toId(baseSpecies(name)));
