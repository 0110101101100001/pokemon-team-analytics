import { useEffect, useRef } from 'react';

// App instalado e aberto por dias: confere de hora em hora se saiu versão nova.
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registra o service worker do app instalável (vite-plugin-pwa, configurado em vite.config.js), só no build de
 * produção. Quando um deploy novo chega, o service worker novo fica esperando e `onUpdateReady(apply)` é chamado;
 * `apply()` troca para a versão nova e recarrega a página. Sem chamar `apply`, a versão nova entra na próxima vez que o
 * app for aberto do zero.
 */
export function useAppUpdate(onUpdateReady) {
  const callback = useRef(onUpdateReady);
  callback.current = onUpdateReady;

  useEffect(() => {
    if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return undefined;
    let cancelled = false;
    let timer = null;
    import('virtual:pwa-register').then(({ registerSW }) => {
      if (cancelled) return;
      const updateSW = registerSW({
        onNeedRefresh: () => callback.current?.(() => updateSW(true)),
        onRegisteredSW: (_url, registration) => {
          if (registration) timer = setInterval(() => registration.update().catch(() => {}), UPDATE_CHECK_MS);
        },
      });
    }).catch(() => {
      // Sem service worker (navegador antigo, modo privado restrito): o site segue funcionando só pela rede.
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
}
