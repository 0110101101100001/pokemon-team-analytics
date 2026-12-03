import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { fetchStaticJson } from '../services/staticData';

/*
  Tradução para o português dos textos em inglês da PokéAPI sobre golpes, habilidades e itens: o efeito
  (public/data/translations/<tipo>.pt.json) e a descrição dos jogos (<tipo>-flavor.pt.json), feita por IA.
  O padrão (inglês ou português) fica nas Preferências e é guardado no navegador. O botão ao lado de cada texto troca
  o idioma no site inteiro até a aba ser fechada, sem mexer no padrão.
*/

const DEFAULT_KEY = 'smearglepedia-effect-translation';
const SESSION_KEY = 'smearglepedia-effect-translation-session';
const FILES = { move: 'moves', ability: 'abilities', item: 'items' };

const listeners = new Set();

function readStorage(storage, key) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage, key, value) {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch {
    // Sem armazenamento (modo privado antigo): a escolha vale só nesta visita.
  }
}

const readDefault = () => readStorage('localStorage', DEFAULT_KEY) === 'pt';

function readCurrent() {
  const session = readStorage('sessionStorage', SESSION_KEY);
  return session ? session === 'pt' : readDefault();
}

const browser = typeof window !== 'undefined';
let defaultOn = browser ? readDefault() : false;
let enabled = browser ? readCurrent() : false;

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  // Outra aba trocou o padrão.
  const onStorage = (event) => {
    if (event.key !== DEFAULT_KEY) return;
    defaultOn = readDefault();
    enabled = readCurrent();
    emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Troca o idioma dos textos no site inteiro até a aba ser fechada (o padrão não muda). */
export function setEffectTranslation(on) {
  enabled = on;
  writeStorage('sessionStorage', SESSION_KEY, on ? 'pt' : 'en');
  emit();
}

/** Muda o padrão das Preferências. A troca vale na hora, também no que já está aberto. */
export function setEffectTranslationDefault(on) {
  defaultOn = on;
  writeStorage('localStorage', DEFAULT_KEY, on ? 'pt' : null);
  writeStorage('sessionStorage', SESSION_KEY, null);
  enabled = on;
  emit();
}

/** O padrão salvo no navegador: true = português (IA), false = inglês original. */
export function useEffectTranslationDefault() {
  return useSyncExternalStore(subscribe, () => defaultOn, () => false);
}

const tables = {};

function useTable(file, on) {
  const [loaded, setLoaded] = useState(() => (tables[file] ? file : null));
  useEffect(() => {
    if (!on || tables[file]) return undefined;
    let active = true;
    fetchStaticJson(`translations/${file}.pt.json`)
      .then((data) => {
        if (!data) return;
        tables[file] = data;
        if (active) setLoaded(file);
      })
      .catch((error) => console.warn('Tradução indisponível:', error));
    return () => { active = false; };
  }, [file, on]);
  return loaded === file || tables[file] ? tables[file] : null;
}

// "hidden-power-fire" é o Hidden Power; o cristal Z segurado vem da PokéAPI como "<nome>-z--held".
const keyFor = (kind, slug) => {
  if (kind === 'move' && slug.startsWith('hidden-power-')) return 'hidden-power';
  if (kind === 'item') return slug.replace(/--held$/, '');
  return slug;
};

// A tradução diz só "tem chance de"; com a chance do golpe, vira "tem 30% de chance de".
const withChance = (text, chance) =>
  chance ? text.replace(/\b([Tt]em|e) chance de/g, `$1 ${chance}% de chance de`) : text;

/**
 * { on, toggle, ready, translate }. `translate(slug, { chance })` devolve { text, lang: 'pt-BR', ai: true } ou null
 * (desligada, ainda carregando ou sem tradução para esse registro). `kind`: 'move', 'ability' ou 'item';
 * `field`: 'effect' (efeito) ou 'flavor' (descrição dos jogos).
 */
export function useEffectTranslation(kind, field = 'effect') {
  const on = useSyncExternalStore(subscribe, () => enabled, () => false);
  const table = useTable(field === 'flavor' ? `${FILES[kind]}-flavor` : FILES[kind], on);
  const toggle = useCallback(() => setEffectTranslation(!enabled), []);
  const translate = useCallback(
    (slug, { chance } = {}) => {
      const text = on && table && slug ? table[keyFor(kind, slug)] : null;
      return text ? { text: withChance(text, chance), lang: 'pt-BR', ai: true } : null;
    },
    [kind, on, table],
  );
  return { on, toggle, ready: !on || Boolean(table), translate };
}
