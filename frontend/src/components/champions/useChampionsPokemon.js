import { useEffect, useState } from 'react';
import {
  baseSpecies, fetchChampionsRoster, fetchChampionsStats, fetchChampionsUsage, fetchSpeciesBuilds, isMega,
} from '../../services/championsMeta';
import { MEGAS } from '../../utils/megas';
import { megaByStone } from '../../utils/champions';
import { resolveSmogonName } from '../../utils/smogon';

export const STONE_BY_MEGA = new Map([...megaByStone(MEGAS)].map(([stone, mega]) => [mega, stone]));
const SPEED_BY_MEGA = new Map(MEGAS.map((mega) => [mega.name, mega.stats[5]]));
const toSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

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

async function loadPokemon(variety, formatId, preferBuilds) {
  const [roster, usage] = await Promise.all([fetchChampionsRoster(formatId), fetchChampionsUsage(formatId)]);
  const usageNames = new Set(usage.rows.map((row) => row.name));
  const rosterNames = new Set(roster.map((row) => row.pokemon));
  const resolved = resolveSmogonName(variety, [...rosterNames, ...usageNames, ...STONE_BY_MEGA.keys()]);
  const species = resolved && sourceSpecies(resolved, rosterNames);
  if (!species) return { status: 'illegal' };
  const builds = await fetchSpeciesBuilds(`${formatId}|${species}`).catch(() => []);
  const megas = megasOf(species, usageNames, builds, rosterNames);
  // Nas Builds, a espécie aberta pela forma base vai direto para a Mega quando só ela tem builds (Charizard: só Mega Y).
  const megaOnly = preferBuilds && !isMega(resolved) && builds.length > 0 && builds.every((build) => build.mega);
  const startForm = isMega(resolved) ? resolved : megaOnly ? builds[0].form : species;
  return { status: 'ready', species, usageNames, builds, megas, startForm };
}

/**
 * Dados do Pokémon em um formato do Champions, comuns às abas Builds e Competitivo: espécie no roster, Megas, builds dos
 * times de torneio (Limitless) e a forma escolhida (Base ou uma Mega). `withStats` busca também o uso do chaos da forma escolhida.
 */
export function useChampionsPokemon(variety, formatId, baseSpeed, { withStats = false, preferBuilds = false } = {}) {
  const [data, setData] = useState({ status: 'loading' });
  const [form, setForm] = useState(null);
  const [stats, setStats] = useState({ status: 'idle', value: null });

  useEffect(() => {
    let active = true;
    setData({ status: 'loading' });
    setForm(null);
    loadPokemon(variety, formatId, preferBuilds)
      .then((loaded) => { if (active) { setData(loaded); setForm(loaded.startForm ?? null); } })
      .catch(() => { if (active) setData({ status: 'error' }); });
    return () => { active = false; };
  }, [variety, formatId, preferBuilds]);

  useEffect(() => {
    if (!withStats || data.status !== 'ready' || !form) return undefined;
    if (!data.usageNames.has(form)) {
      setStats({ status: 'done', value: null });
      return undefined;
    }
    const controller = new AbortController();
    setStats({ status: 'loading', value: null });
    fetchChampionsStats(form, formatId, { signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setStats({ status: 'done', value }); })
      .catch(() => { if (!controller.signal.aborted) setStats({ status: 'done', value: null }); });
    return () => controller.abort();
  }, [withStats, data, form, formatId]);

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
    speed: megaForm ? SPEED_BY_MEGA.get(toSlug(form)) : baseSpeed,
  };
}
