import { useSyncExternalStore } from 'react';

/*
  Economia de dados: com ela, a grade usa sempre a pixel art, a ficha abre no sprite 2D parado e o shiny e as costas
  não são baixados antes do clique. Depende do aparelho e da rede, então fica guardada no navegador (Preferências);
  sem escolha salva, segue o modo de economia de dados do próprio navegador (navigator.connection.saveData).
*/

const STORAGE_KEY = 'smearglepedia-data-saver';
const listeners = new Set();

function readSaver() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'on' || stored === 'off') return stored === 'on';
  } catch {
    // Sem armazenamento: vale o navegador.
  }
  return Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
}

let saver = typeof window === 'undefined' ? false : readSaver();

export const isDataSaverOn = () => saver;

function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY) return;
    saver = readSaver();
    listeners.forEach((each) => each());
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function setDataSaver(on) {
  saver = Boolean(on);
  try {
    window.localStorage.setItem(STORAGE_KEY, saver ? 'on' : 'off');
  } catch {
    // Sem armazenamento: a escolha vale só nesta visita.
  }
  listeners.forEach((listener) => listener());
}

export function useDataSaver() {
  return useSyncExternalStore(subscribe, isDataSaverOn, () => false);
}
