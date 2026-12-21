import { memo } from 'react';
import { ArrowUp } from 'lucide-react';
import { useScrollCollapsed } from '../hooks/useScrollCollapsed';
import { prefersReducedMotion } from '../utils/motion';

/** Telas que rolam suave no fim do caminho; o resto é pulado de uma vez. */
const SMOOTH_SCREENS = 2;
/** Quantas vezes retoma a rolagem suave se ela parar antes do topo; depois disso, vai direto. */
const MAX_RETRIES = 2;
/** Se o navegador não tiver `scrollend`, confere depois deste tempo. */
const FALLBACK_MS = 1500;

const CANCEL_EVENTS = ['wheel', 'touchstart', 'keydown'];

/**
 * Leva ao topo. A grade virtual corrige a rolagem quando mede linhas acima da tela, e o header muda de altura perto
 * do topo: as duas coisas interrompem a rolagem suave no meio do caminho. Por isso, longe do topo pula para perto e
 * só as últimas telas rolam suave; se a rolagem parar antes do topo, retoma, e na última tentativa vai direto.
 * Se a pessoa rolar ou teclar no meio, desiste.
 */
function scrollToTop() {
  if (prefersReducedMotion()) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  const span = SMOOTH_SCREENS * window.innerHeight;
  if (window.scrollY > span) window.scrollTo({ top: span, behavior: 'instant' });

  let retries = 0;
  let fallback = 0;
  const cleanup = () => {
    clearTimeout(fallback);
    window.removeEventListener('scrollend', onEnd);
    CANCEL_EVENTS.forEach((type) => window.removeEventListener(type, cleanup));
  };
  function onEnd() {
    clearTimeout(fallback);
    if (window.scrollY <= 0) return cleanup();
    if (retries >= MAX_RETRIES) {
      cleanup();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    retries += 1;
    start();
  }
  function start() {
    fallback = setTimeout(onEnd, FALLBACK_MS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  window.addEventListener('scrollend', onEnd);
  CANCEL_EVENTS.forEach((type) => window.addEventListener(type, cleanup, { passive: true, once: true }));
  start();
}

/** Aparece depois de umas duas telas de rolagem, no canto inferior esquerdo, e leva de volta ao topo. */
function BackToTopButton() {
  const visible = useScrollCollapsed({ collapseAt: 1200, expandAt: 800 });

  return (
    <button
      type="button"
      onClick={scrollToTop}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      className={`btn-outline back-to-top fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-4 z-30 h-11 w-11 p-0 transition-[opacity,transform,box-shadow,background-color] sm:bottom-6 sm:left-6 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <ArrowUp className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}

export default memo(BackToTopButton);
