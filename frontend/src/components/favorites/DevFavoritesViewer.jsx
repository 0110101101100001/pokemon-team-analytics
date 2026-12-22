import { memo, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Modal from '../ui/Modal';
import { matchesMedia } from '../../hooks/useMediaQuery';

// Exportada por esta mesma aba (Baixar imagem), em pixel art e no tema Smeargle.
const IMAGE = { src: '/favoritos-dev.webp', width: 3072, height: 2272 };

// Largura da imagem ampliada: sprites e nomes legíveis, arrastando com o dedo.
const ZOOM_WIDTH = 1280;
// Até esta largura de tela a imagem abre ampliada; inteira, ela fica pequena demais para ler.
const NARROW = '(max-width: 767px)';

const LINK = 'rounded-md text-sm text-ink underline decoration-muted/50 underline-offset-4 hover:text-accent-text focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/** O quadro de favoritos do dev, em uma janela por cima da aba. */
function DevFavoritesViewer({ onClose }) {
  const titleId = useId();
  const closeRef = useRef(null);
  const [zoomed, setZoomed] = useState(() => matchesMedia(NARROW));

  return (
    <Modal
      onClose={onClose}
      initialFocusRef={closeRef}
      labelledBy={titleId}
      overlayClassName="fixed inset-0 z-[80] flex items-center justify-center bg-scrim p-2 animate-fade-in motion-reduce:animate-none sm:p-4"
      className={`flex max-h-full w-full max-w-6xl flex-col paper-card shadow-panel ${zoomed ? 'h-full' : ''}`}
    >
      <header className="flex items-center gap-3 border-b border-ink-soft/25 px-4 py-2">
        <h2 id={titleId} className="min-w-0 flex-1 font-serif text-lg font-bold text-ink">Favoritos do dev</h2>
        <button type="button" onClick={() => setZoomed((value) => !value)} aria-pressed={zoomed} className={`${LINK} cursor-pointer`}>
          {zoomed ? 'Ajustar à tela' : 'Ampliar'}
        </button>
        <a href={IMAGE.src} target="_blank" rel="noopener noreferrer" className={LINK}>
          Tamanho real<span className="sr-only"> (abre em nova aba)</span>
        </a>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-soft/20 bg-surface text-muted transition-colors hover:border-ink-soft/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-ink p-1">
        <img
          src={IMAGE.src}
          width={IMAGE.width}
          height={IMAGE.height}
          decoding="async"
          alt="Quadro de favoritos do Kaíque: um Pokémon por tipo em cada geração, mais inicial, forma alternativa, lendário, o time e categorias como fóssil e Eeveelution."
          onClick={() => setZoomed((value) => !value)}
          style={zoomed ? { width: ZOOM_WIDTH } : undefined}
          className={zoomed
            ? 'mx-auto h-auto max-w-none cursor-zoom-out'
            : 'mx-auto h-auto max-h-[calc(100dvh-6rem)] w-auto max-w-full cursor-zoom-in'}
        />
      </div>
    </Modal>
  );
}

export default memo(DevFavoritesViewer);
