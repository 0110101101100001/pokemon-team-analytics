import { useSyncExternalStore } from 'react';
import { DEFAULT_THEME } from './themes';

// Tema do <html> (o script do <head> já o define antes da primeira pintura; depois, o controlador do tema).
export const subscribeTheme = (onChange) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};

export const readTheme = () => (typeof document === 'undefined' ? DEFAULT_THEME : document.documentElement.dataset.theme || DEFAULT_THEME);

/** O tema ativo, atualizado a cada troca. */
export const useActiveTheme = () => useSyncExternalStore(subscribeTheme, readTheme, () => DEFAULT_THEME);
