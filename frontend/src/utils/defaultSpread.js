import { FORMAT_STATS_TIER } from '../preferences/preferences';
import { preferencesStore } from '../preferences/usePreferences';
import { fetchSmogonNames, fetchSmogonStats } from '../services/smogonMeta';
import { baseStatsOf, loadBattleData } from './battleData';
import { resolveSmogonName } from './smogon';
import { MAX_EV, NATURES, STAT_KEYS, createBattleSet, evTotal, withSpread } from './stats';
import { setFromUsage } from './sketchSets';
import { pointsFromSet, toChampionsSet } from './teamRules';
import { fetchChampionsUsage } from '../services/championsMeta';

/** Set vazio de quem entra no time escolhido à mão, já no nível da preferência "Nível dos Pokémon novos". */
export function newMemberSet() {
  const level = Number(preferencesStore.getState().values.default_level);
  const set = createBattleSet();
  return level >= 1 && level <= set.level ? { ...set, level } : set;
}

/** Set ainda como saiu de createBattleSet: sem EVs e com a natureza neutra padrão. Se a pessoa já mexeu, fica como está. */
export const untouchedSet = (set) => evTotal(set.evs) === 0 && set.nature === 'hardy';

// "Adamant:0/252/0/0/4/252": natureza e os seis EVs, na ordem HP/Atk/Def/SpA/SpD/Spe.
const SMOGON_SPREAD = /^([A-Za-z]+):(\d+(?:\/\d+){5})$/;
const NATURE_NAMES = new Set(NATURES.map((nature) => nature.name));

/** O spread mais usado de um registro de spreads da Smogon como { nature, evs }, ou null sem nenhum válido. */
export function topSmogonSpread(spreads) {
  const ranked = Object.entries(spreads ?? {}).sort(([, a], [, b]) => b - a);
  for (const [key] of ranked) {
    const match = SMOGON_SPREAD.exec(key);
    const nature = match?.[1].toLowerCase();
    if (!match || !NATURE_NAMES.has(nature)) continue;
    const values = match[2].split('/').map(Number);
    return { nature, evs: Object.fromEntries(STAT_KEYS.map((stat, index) => [stat, Math.min(values[index], MAX_EV)])) };
  }
  return null;
}

/**
 * Spread mais usado da entrada da Pokédex ({ name, species, isForm }) no tier do formato padrão da conta; sem dados
 * nele, no OU. Null quando o Pokémon não aparece nas estatísticas.
 */
export async function fetchSmogonSpread(entry) {
  const name = resolveSmogonName(entry, await fetchSmogonNames());
  if (!name) return null;
  const preferred = FORMAT_STATS_TIER[preferencesStore.getState().values.default_format] ?? 'gen9ou';
  for (const tier of new Set([preferred, 'gen9ou'])) {
    const spread = topSmogonSpread((await fetchSmogonStats(name, tier))?.spreads);
    if (spread) return spread;
  }
  return null;
}

// { nature, evs } da preferência para a entrada, ou null (sem EVs, ou sem dados para montar a distribuição).
async function preferredSpread(entry, spread) {
  if (spread === 'smogon') return fetchSmogonSpread(entry);
  if (spread !== 'offense' && spread !== 'bulk') return null;
  const base = baseStatsOf(await loadBattleData(), entry.id);
  if (!base) return null;
  const { nature, evs } = withSpread(createBattleSet(), base, spread);
  return { nature, evs };
}

/**
 * EVs e natureza da preferência "EVs dos Pokémon novos" (Configurações → Preferências) para quem acabou de entrar
 * no time. A distribuição vem de dados baixados à parte (atributos base ou estatísticas da Smogon): o membro entra
 * na hora com o set vazio e recebe a distribuição quando os dados chegam, se o set ainda não foi editado.
 * `setTeam` recebe uma função (time atual) → time novo, como o setState do App.
 */
export function applyDefaultSpread(setTeam, member) {
  preferredSpread(member, preferencesStore.getState().values.default_spread)
    .then((spread) => {
      if (!spread) return;
      setTeam((current) => current.map((existing) => (
        existing.id === member.id && untouchedSet(existing.set) ? { ...existing, set: { ...existing.set, ...spread } } : existing
      )));
    })
    // Sem os dados, o membro fica com o set vazio, como antes.
    .catch(() => {});
}

/** Set ainda sem item, habilidade escolhida nem golpes: o pré-preenchimento só entra em um set assim. */
const emptyChoices = (set) => !set.item && !set.ability && set.moves.every((move) => !move);

/**
 * Item, habilidade e os quatro golpes mais usados na Smogon (tier do formato padrão; sem dados nele, o OU), ou null
 * quando o Pokémon não aparece nas estatísticas. EVs e natureza ficam com a preferência (applyDefaultSpread).
 */
export async function fetchSmogonChoices(entry) {
  const name = resolveSmogonName(entry, await fetchSmogonNames());
  if (!name) return null;
  const preferred = FORMAT_STATS_TIER[preferencesStore.getState().values.default_format] ?? 'gen9ou';
  for (const tier of new Set([preferred, 'gen9ou'])) {
    const stat = await fetchSmogonStats(name, tier);
    if (!stat || !Object.keys(stat.moves).length) continue;
    const { item, ability, moves } = setFromUsage(stat, await loadBattleData());
    return { item, ability, moves };
  }
  return null;
}

/**
 * Quem entra no time escolhido à mão já vem com o set mais usado da Smogon (item, habilidade, golpes), se a pessoa
 * ainda não escolheu nada disso. "Limpar set" no editor volta ao set vazio.
 */
export function applySmogonChoices(setTeam, member) {
  fetchSmogonChoices(member)
    .then((choices) => {
      if (!choices) return;
      setTeam((current) => current.map((existing) => (
        existing.id === member.id && emptyChoices(existing.set) ? { ...existing, set: { ...existing.set, ...choices } } : existing
      )));
    })
    .catch(() => {});
}

/**
 * Set mais usado do Pokémon no formato do Champions: natureza e pontos do spread (no Champions os spreads já vêm em
 * pontos, "Adamant:2/32/0/0/0/32"), item, habilidade e golpes. Null quando ele não aparece nos dados do formato.
 */
export async function fetchChampionsSet(entry, formatId) {
  const { rows } = await fetchChampionsUsage(formatId);
  const name = resolveSmogonName(entry, rows.map((row) => row.name));
  const stat = name && await fetchSmogonStats(name, formatId);
  if (!stat) return null;
  const spread = topSmogonSpread(stat.spreads);
  const choices = Object.keys(stat.moves ?? {}).length ? setFromUsage(stat, await loadBattleData()) : {};
  return {
    ...(choices.item && { item: choices.item, ability: choices.ability, moves: choices.moves }),
    ...(spread && { nature: spread.nature, statPoints: spread.evs }),
  };
}

/**
 * Quem entra em um time do Champions já vem com o set mais usado no formato, se a pessoa ainda não mexeu no set.
 * Os pontos passam por toChampionsSet, que também acerta os EVs equivalentes.
 */
export function applyChampionsSet(setTeam, member, formatId) {
  fetchChampionsSet(member, formatId)
    .then((found) => {
      if (!found) return;
      setTeam((current) => current.map((existing) => {
        if (existing.id !== member.id || !untouchedSet(existing.set) || !emptyChoices(existing.set)) return existing;
        const { statPoints, ...rest } = found;
        return { ...existing, set: toChampionsSet({ ...existing.set, ...rest }, statPoints && pointsFromSet({ statPoints })) };
      }));
    })
    .catch(() => {});
}
