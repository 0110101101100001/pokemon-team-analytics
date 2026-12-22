import { useQuery } from '@tanstack/react-query';
import { fetchRegionalDex } from '../services/api';
import { queryClient } from '../services/queryClient';

/**
 * Numeração de uma Pokédex regional: { status, numbers } com `numbers` = Map número nacional → número regional.
 * `slug` nulo desliga o hook (visão nacional).
 */
export function useRegionalDex(slug) {
  const { data: numbers = null, isError } = useQuery(
    { queryKey: ['regional-dex', slug], queryFn: () => fetchRegionalDex(slug), enabled: Boolean(slug) },
    queryClient,
  );
  if (!slug) return { status: 'idle', numbers };
  return { status: numbers ? 'ready' : isError ? 'error' : 'loading', numbers };
}

/**
 * Entradas da grade para uma dex regional, na ordem e com o número do jogo.
 * Quando a espécie tem forma nativa da região do jogo (Meowth de Alola em Sun/Moon), só ela entra;
 * formas regionais de outras regiões ficam de fora.
 */
export function buildRegionalEntries(pokemonList, numbers, region) {
  const bySpecies = new Map();
  for (const entry of pokemonList) {
    if (!numbers.has(entry.number) || (entry.region && entry.region !== region)) continue;
    const forms = bySpecies.get(entry.number);
    if (forms) forms.push(entry);
    else bySpecies.set(entry.number, [entry]);
  }

  const entries = [];
  for (const [nationalNumber, forms] of bySpecies) {
    const native = region ? forms.filter((entry) => entry.region === region) : [];
    for (const entry of native.length ? native : forms) {
      entries.push({ ...entry, number: numbers.get(nationalNumber), nationalNumber });
    }
  }
  return entries.sort((a, b) => a.number - b.number || a.id - b.id);
}
