import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../utils/browserStorage';

/*
  "Efeitos do tema" (Configurações → Aparência): liga ou desliga as decorações animadas dos temas especiais
  (ThemeFx). Fica só neste navegador; o padrão é ligado. Atende a WCAG 2.2.2 (pausar o que se move).
*/
export const THEME_FX_STORAGE_KEY = 'smearglepedia-theme-fx';

const listeners = new Set();
let enabled = readStored(THEME_FX_STORAGE_KEY) !== 'off';

export const getThemeFxEnabled = () => enabled;

export function setThemeFxEnabled(next) {
  enabled = Boolean(next);
  writeStored(THEME_FX_STORAGE_KEY, enabled ? 'on' : 'off');
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useThemeFxEnabled = () => useSyncExternalStore(subscribe, getThemeFxEnabled, getThemeFxEnabled);
