import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchStaticJson } from '../services/staticData';

/*
  Altura da escala da ficha: 'accurate' (padrão) usa a altura em pé tirada dos modelos 3D pelo PokéSprites
  (public/data/accurate-heights.json, gerado por npm run build:heights); 'pokedex', a medida oficial, que em
  serpentiformes e quadrúpedes é o comprimento do corpo. A escolha fica nas Preferências e é guardada no navegador.
*/

const STORAGE_KEY = 'smearglepedia-height-mode';
export const HEIGHT_MODES = [
  { value: 'accurate', label: 'Accurate' },
  { value: 'pokedex', label: 'Pokédex' },
];

const listeners = new Set();

function readMode() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'pokedex' ? 'pokedex' : 'accurate';
  } catch {
    return 'accurate';
  }
}

let mode = typeof window === 'undefined' ? 'accurate' : readMode();

function subscribe(listener) {
  listeners.add(listener);
  // Outra aba trocou a escolha.
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY) return;
    mode = readMode();
    listeners.forEach((each) => each());
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function setHeightMode(next) {
  mode = next === 'pokedex' ? 'pokedex' : 'accurate';
  try {
    if (mode === 'accurate') window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Sem armazenamento: a escolha vale só nesta visita.
  }
  listeners.forEach((listener) => listener());
}

export function useHeightMode() {
  return useSyncExternalStore(subscribe, () => mode, () => 'accurate');
}

let table = null;

/**
 * { ready, meters }: a altura Accurate da forma `pokemonId` (id da PokéAPI), ou meters null quando ela é igual à da
 * Pokédex. Com `on` falso (modo Pokédex) nem baixa o arquivo. Se o arquivo falhar, fica pronto sem altura própria.
 */
export function useAccurateHeight(pokemonId, on) {
  const [loaded, setLoaded] = useState(Boolean(table));
  useEffect(() => {
    if (!on || table) return undefined;
    let active = true;
    fetchStaticJson('accurate-heights.json')
      .then((data) => { table = data ?? {}; })
      .catch((error) => console.warn('Alturas Accurate indisponíveis:', error))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [on]);
  if (!on) return { ready: true, meters: null };
  if (!loaded && !table) return { ready: false, meters: null };
  return { ready: true, meters: table?.[pokemonId] ?? null };
}
