import { useSyncExternalStore } from 'react';

/*
  Idioma dos nomes dos tipos: 'pt' (padrão, "Fogo") ou 'en' ("Fire"). Fica nas Preferências e é guardado no navegador,
  como o idioma dos textos da PokéAPI. typeLabel (labels.js) lê o idioma atual; os componentes usam useTypeLabel,
  que também os faz renderizar de novo quando a escolha muda.
*/

const STORAGE_KEY = 'smearglepedia-type-language';
const listeners = new Set();

function readLanguage() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'pt';
  } catch {
    return 'pt';
  }
}

let language = typeof window === 'undefined' ? 'pt' : readLanguage();

export const getTypeLanguage = () => language;

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeTypeLanguage(listener) {
  listeners.add(listener);
  // Outra aba trocou a escolha.
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY) return;
    language = readLanguage();
    emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function setTypeLanguage(next) {
  language = next === 'en' ? 'en' : 'pt';
  try {
    if (language === 'pt') window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Sem armazenamento: a escolha vale só nesta visita.
  }
  emit();
}

export function useTypeLanguage() {
  return useSyncExternalStore(subscribeTypeLanguage, getTypeLanguage, () => 'pt');
}
