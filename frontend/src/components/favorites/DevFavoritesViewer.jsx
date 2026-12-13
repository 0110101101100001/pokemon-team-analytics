import { memo, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalBehavior } from '../../hooks/useModalBehavior';

// Exportada por esta mesma aba (Baixar imagem), em pixel art e no tema Smeargle.
const IMAGE = { src: '/favoritos-dev.webp', width: 3072, height: 2272 };

const LINK = 'rounded-md text-sm text-ink underline decoration-umber/50 underline-offset-4 hover:text-olive-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/** O quadro de favoritos do dev, em uma janela por cima da aba. */
function DevFavoritesViewer({ onClose }) {
  const titleId = useId();
  const closeRef = useRef(null);
  useModalBehavior(onClose, closeRef);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-scrim p-2 animate-fade-in motion-reduce:animate-none sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="flex max-h-full w-full max-w-6xl flex-col paper-card shadow-panel">
        <header className="flex items-center gap-3 border-b border-sepia/25 px-4 py-2">
          <h2 id={titleId} className="min-w-0 flex-1 font-serif text-lg font-bold text-ink">Favoritos do dev</h2>
          <a href={IMAGE.src} target="_blank" rel="noopener noreferrer" className={LINK}>
            Tamanho real<span className="sr-only"> (abre em nova aba)</span>
          </a>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-soft/20 bg-paper text-umber transition-colors hover:border-ink-soft/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-auto overscroll-contain bg-ink p-1">
          <img
            src={IMAGE.src}
            width={IMAGE.width}
            height={IMAGE.height}
            decoding="async"
            alt="Quadro de favoritos do Kaíque: um Pokémon por tipo em cada geração, mais inicial, forma alternativa, lendário, o time e categorias como fóssil e Eeveelution."
            className="mx-auto h-auto max-h-[calc(100vh-6rem)] w-auto max-w-full"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(DevFavoritesViewer);
