import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePreferences } from '../preferences/usePreferences';

/*
  Movimento reduzido: "Reduzir animações" da conta (Aparência) ou a preferência do sistema. Os sprites animados (GIF)
  também param: aparece o primeiro quadro, como no modal de sprites por geração.
*/

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeSystem(listener) {
  const list = window.matchMedia?.(QUERY);
  list?.addEventListener?.('change', listener);
  return () => list?.removeEventListener?.('change', listener);
}
const readSystem = () => Boolean(window.matchMedia?.(QUERY).matches);

/** true com "Reduzir animações" ligado na conta ou no sistema. */
export function useReducedMotion() {
  const { reduce_motion: chosen } = usePreferences().values;
  const system = useSyncExternalStore(subscribeSystem, readSystem, () => false);
  return chosen || system;
}

export const isGifUrl = (url) => /\.gif(\?|$)/i.test(url ?? '');

/**
 * Primeiro quadro de um GIF como imagem parada (canvas → data URL), com `enabled`. Null até ficar pronto. Se o canvas
 * não puder ler os pixels (CORS), devolve `unreadable`, uma imagem parada do mesmo sprite; sem ela, o próprio GIF,
 * que aparece animado. `onError` se a imagem não carregar.
 */
export function useFirstFrame(url, enabled, onError, unreadable = null) {
  const [frame, setFrame] = useState(null);
  useEffect(() => {
    setFrame(null);
    if (!enabled || !url) return undefined;
    let active = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        if (active) setFrame(canvas.toDataURL());
      } catch (error) {
        console.warn('GIF sem leitura de pixels:', error);
        if (active) setFrame(unreadable ?? url);
      }
    };
    image.onerror = () => active && onError?.();
    image.src = url;
    return () => { active = false; };
  }, [url, enabled, onError, unreadable]);
  return frame;
}
