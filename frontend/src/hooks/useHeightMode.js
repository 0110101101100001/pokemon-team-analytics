import { useEffect, useState } from 'react';
import { createLocalStore } from '../utils/localStore';
import { fetchStaticJson } from '../services/staticData';

/*
  Altura da escala da ficha: 'accurate' (padrão) usa a altura em pé tirada dos modelos 3D pelo PokéSprites
  (public/data/accurate-heights.json, gerado por npm run build:heights); 'pokedex', a medida oficial, que em
  serpentiformes e quadrúpedes é o comprimento do corpo. A escolha fica nas Preferências e é guardada no navegador.
*/

export const HEIGHT_MODES = [
  { value: 'accurate', label: 'Accurate' },
  { value: 'pokedex', label: 'Pokédex' },
];

const store = createLocalStore({
  key: 'smearglepedia-height-mode',
  parse: (stored) => (stored === 'pokedex' ? 'pokedex' : 'accurate'),
  serialize: (next) => (next === 'pokedex' ? 'pokedex' : null),
  fallback: 'accurate',
});

export const setHeightMode = store.set;
export const useHeightMode = store.useValue;

let table = null;
const isHeightTable = (data) => Boolean(data) && typeof data === 'object' && !Array.isArray(data);

/**
 * { ready, meters }: a altura Accurate da forma `pokemonId` (id da PokéAPI), ou meters null quando ela é igual à da
 * Pokédex que a ficha mostra (`pokedexM`, da PokéAPI). Com `on` falso (modo Pokédex) nem baixa o arquivo. Se o arquivo
 * falhar, fica pronto sem altura própria.
 */
export function useAccurateHeight(pokemonId, pokedexM, on) {
  const [loaded, setLoaded] = useState(Boolean(table));
  useEffect(() => {
    if (!on || table) return undefined;
    let active = true;
    fetchStaticJson('accurate-heights.json')
      .then((data) => { table = isHeightTable(data) ? data : {}; })
      .catch((error) => console.warn('Alturas Accurate indisponíveis:', error))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [on]);
  if (!on) return { ready: true, meters: null };
  if (!loaded && !table) return { ready: false, meters: null };
  const meters = table && Object.hasOwn(table, pokemonId) ? table[pokemonId] : null;
  const usable = Number.isFinite(meters) && meters > 0 && meters !== pokedexM;
  return { ready: true, meters: usable ? meters : null };
}
