import { useSyncExternalStore } from 'react';

/**
 * Escolha guardada no localStorage do navegador, com o valor atual em memória e aviso a quem assina quando ela muda,
 * também em outra aba. `parse` transforma o texto salvo (null quando não há) no valor; `serialize` faz o caminho
 * inverso e devolve null para apagar a chave e voltar ao padrão. `fallback` é o valor fora do navegador.
 */
export function createLocalStore({ key, parse, serialize, fallback }) {
  const listeners = new Set();

  function read() {
    try {
      return parse(window.localStorage.getItem(key));
    } catch {
      return parse(null);
    }
  }

  let value = typeof window === 'undefined' ? fallback : read();
  const get = () => value;
  const emit = () => listeners.forEach((listener) => listener());

  function subscribe(listener) {
    listeners.add(listener);
    const onStorage = (event) => {
      if (event.key !== key) return;
      value = read();
      emit();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  }

  function set(next) {
    const text = serialize(next);
    value = parse(text);
    try {
      if (text === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, text);
    } catch {
      // Sem armazenamento: a escolha vale só nesta visita.
    }
    emit();
  }

  const useValue = () => useSyncExternalStore(subscribe, get, () => fallback);

  return { get, set, subscribe, useValue };
}
