import { useEffect, useState } from 'react';
import {
  baseSpecies, fetchChampionsBuilds, fetchChampionsRoster, fetchChampionsStats, fetchChampionsUsage, isMega,
} from '../../services/championsMeta';
import { MEGAS } from '../../utils/megas';
import { megaByStone } from '../../utils/champions';
import { resolveSmogonName } from '../../utils/smogon';

export const STONE_BY_MEGA = new Map([...megaByStone(MEGAS)].map(([stone, mega]) => [mega, stone]));
const SPEED_BY_MEGA = new Map(MEGAS.map((mega) => [mega.name, mega.stats[5]]));
const toSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Megas da espécie no formato: as que têm uso próprio no chaos e as que aparecem nas builds com a Mega Stone. */
function megasOf(species, usageNames, builds) {
  const items = new Set(builds.map((build) => build.item));
  return [...STONE_BY_MEGA]
    .filter(([mega, stone]) => baseSpecies(mega) === species && (usageNames.has(mega) || items.has(stone)))
    .map(([mega]) => mega)
    .sort();
}

async function loadPokemon(variety, formatId, preferBuilds) {
  const [roster, usage] = await Promise.all([fetchChampionsRoster(formatId), fetchChampionsUsage(formatId)]);
  const usageNames = new Set(usage.rows.map((row) => row.name));
  const resolved = resolveSmogonName(variety, [...roster.map((row) => row.pokemon), ...usageNames, ...STONE_BY_MEGA.keys()]);
  const species = resolved && baseSpecies(resolved);
  if (!species || !roster.some((row) => row.pokemon === species)) return { status: 'illegal' };
  const builds = await fetchChampionsBuilds(`${formatId}|${species}`).catch(() => []);
  const megas = megasOf(species, usageNames, builds);
  // Nas Builds, a espécie aberta pela forma base vai direto para a Mega quando só ela tem builds (Charizard: só Mega Y).
  const stones = new Set(megas.map((mega) => STONE_BY_MEGA.get(mega)));
  const megaOnly = preferBuilds && !isMega(resolved) && builds.length > 0 && builds.every((build) => stones.has(build.item));
  const startForm = isMega(resolved) ? resolved : megaOnly ? megas.find((mega) => STONE_BY_MEGA.get(mega) === builds[0].item) : species;
  return { status: 'ready', species, usageNames, builds, megas, startForm };
}

/**
 * Dados do Pokémon em um formato do Champions, comuns às abas Builds e Competitivo: espécie no roster, Megas, builds do
 * Pikalytics e a forma escolhida (Base ou uma Mega). `withStats` busca também o uso do chaos da forma escolhida.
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
      ...data.megas.map((mega) => ({ value: mega, label: mega.replace(`${data.species}-`, '').replace(/-/g, ' ') })),
    ]
    : [];
  return {
    data, form, setForm, stats, megaForm, formOptions,
    stone: megaForm ? STONE_BY_MEGA.get(form) : null,
    speed: megaForm ? SPEED_BY_MEGA.get(toSlug(form)) : baseSpeed,
  };
}
