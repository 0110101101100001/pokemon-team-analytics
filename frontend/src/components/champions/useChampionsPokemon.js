import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  championsRosterQuery, championsSpeciesBuildsQuery, championsStatsQuery, championsUsageQuery,
} from '../../hooks/championsQueries';
import { baseSpecies, isMega } from '../../services/championsMeta';
import { queryClient } from '../../services/queryClient';
import { MEGAS } from '../../utils/megas';
import { megaByStone } from '../../utils/champions';
import { toPokeApiSlug } from '../../utils/slug';
import { resolveSmogonName } from '../../utils/smogon';

export const STONE_BY_MEGA = new Map([...megaByStone(MEGAS)].map(([stone, mega]) => [mega, stone]));
const SPEED_BY_MEGA = new Map(MEGAS.map((mega) => [mega.name, mega.stats[5]]));

/**
 * Espécie do roster de onde a forma sai: a própria ou a base da Mega. Quando a base não está no roster, a forma
 * especial que está (a Floette-Mega sai da Floette-Eternal).
 */
function sourceSpecies(name, rosterNames) {
  const base = baseSpecies(name);
  if (rosterNames.has(base)) return base;
  if (!isMega(name)) return null;
  return [...rosterNames].find((pokemon) => pokemon.startsWith(`${base}-`) && !isMega(pokemon)) ?? null;
}

/** Megas da espécie no formato: as que têm uso próprio no chaos e as que aparecem nas builds de torneio. */
function megasOf(species, usageNames, builds, rosterNames) {
  const forms = new Set(builds.map((build) => build.form));
  return [...STONE_BY_MEGA.keys()]
    .filter((mega) => (usageNames.has(mega) || forms.has(mega)) && sourceSpecies(mega, rosterNames) === species)
    .sort();
}

/** Quem é o Pokémon no formato: a espécie do roster, null se ele não está liberado. */
function identify(variety, roster, usage) {
  const usageNames = new Set(usage.rows.map((row) => row.name));
  const rosterNames = new Set(roster.map((row) => row.pokemon));
  const resolved = resolveSmogonName(variety, [...rosterNames, ...usageNames, ...STONE_BY_MEGA.keys()]);
  return { resolved, species: resolved ? sourceSpecies(resolved, rosterNames) : null, usageNames, rosterNames };
}

/** Megas, builds e a forma em que a ficha abre. */
function readyData({ resolved, species, usageNames, rosterNames }, builds, preferBuilds) {
  // Nas Builds, a espécie aberta pela forma base vai direto para a Mega quando só ela tem builds (Charizard: só Mega Y).
  const megaOnly = preferBuilds && !isMega(resolved) && builds.length > 0 && builds.every((build) => build.mega);
  const startForm = isMega(resolved) ? resolved : megaOnly ? builds[0].form : species;
  return { status: 'ready', species, usageNames, builds, megas: megasOf(species, usageNames, builds, rosterNames), startForm };
}

const NO_BUILDS = [];
const IDLE = { status: 'idle', value: null };
const LOADING = { status: 'loading', value: null };

/**
 * Dados do Pokémon em um formato do Champions, comuns às abas Builds e Competitivo: espécie no roster, Megas, builds dos
 * times de torneio (Limitless) e a forma escolhida (Base ou uma Mega). `withStats` busca também o uso do chaos da forma escolhida.
 */
export function useChampionsPokemon(variety, formatId, baseSpeed, { withStats = false, preferBuilds = false } = {}) {
  const [choice, setChoice] = useState({ key: null, form: null });
  const roster = useQuery(championsRosterQuery(formatId), queryClient);
  const usage = useQuery(championsUsageQuery(formatId), queryClient);
  const identity = useMemo(
    () => (roster.data && usage.data ? identify(variety, roster.data, usage.data) : null),
    [variety, roster.data, usage.data],
  );
  const builds = useQuery(championsSpeciesBuildsQuery(formatId, identity?.species), queryClient);

  const failed = roster.isError || usage.isError;
  const data = useMemo(() => {
    if (failed) return { status: 'error' };
    if (!identity) return { status: 'loading' };
    if (!identity.species) return { status: 'illegal' };
    if (builds.isPending) return { status: 'loading' };
    // Sem as builds de torneio, a ficha segue com o uso da Smogon.
    return readyData(identity, builds.data ?? NO_BUILDS, preferBuilds);
  }, [failed, identity, builds.isPending, builds.data, preferBuilds]);

  // A forma escolhida vale para este Pokémon neste formato; em outro, volta à de abertura.
  const key = `${formatId}|${variety.name}`;
  const form = (choice.key === key ? choice.form : data.startForm) ?? null;
  const setForm = (value) => setChoice({ key, form: value });

  const wantsStats = withStats && data.status === 'ready';
  const hasUsage = wantsStats && data.usageNames.has(form);
  const usageStats = useQuery({ ...championsStatsQuery(formatId, form), enabled: hasUsage }, queryClient);
  let stats = IDLE;
  if (hasUsage && usageStats.isPending) stats = LOADING;
  else if (wantsStats) stats = { status: 'done', value: usageStats.data ?? null };

  const megaForm = data.status === 'ready' && form !== data.species;
  const formOptions = data.status === 'ready' && data.megas.length
    ? [
      { value: data.species, label: 'Base' },
      ...data.megas.map((mega) => ({ value: mega, label: mega.slice(baseSpecies(mega).length + 1).replace(/-/g, ' ') })),
    ]
    : [];
  return {
    data, form, setForm, stats, megaForm, formOptions,
    stone: megaForm ? STONE_BY_MEGA.get(form) : null,
    speed: megaForm ? SPEED_BY_MEGA.get(toPokeApiSlug(form)) : baseSpeed,
  };
}
