import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { trapFocus, useModalBehavior } from '../../hooks/useModalBehavior';

/*
  Moldura comum das fichas (Pokémon e treinador): o mesmo fundo, a mesma entrada (até 200ms, nenhuma com
  prefers-reduced-motion), Esc fecha, o Tab não sai da janela, ← → andam pela lista e o foco volta ao card ao fechar.
  O cabeçalho de cada ficha usa RecordCloseButton e RecordNav, então o fechar fica sempre no canto de cima à direita
  e Anterior/Próximo logo antes dele (no celular, em um rodapé com RecordNavFooter).
*/

const NAV_BUTTON =
  'inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm border-[1.5px] border-ink/40 bg-paper px-2.5 font-reading text-sm text-ink transition-colors hover:border-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-default disabled:opacity-40 max-sm:h-11 max-sm:flex-1 max-sm:justify-center';

export const RECORD_CLOSE_BUTTON =
  'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink bg-paper text-ink transition-colors hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-sm:h-11 max-sm:w-11';

const isTypingTarget = (element) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(element?.tagName);

export function RecordCloseButton({ onClose, buttonRef, label = 'Fechar' }) {
  return (
    <button ref={buttonRef} type="button" onClick={onClose} aria-label={label} title={label} className={RECORD_CLOSE_BUTTON}>
      <X className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

// Só a seta, do tamanho dos botões de ícone da ficha (36px; 44px no celular).
const NAV_ICON_BUTTON =
  'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/40 bg-paper text-ink transition-colors hover:border-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-default disabled:opacity-40 max-sm:h-11 max-sm:w-11 max-sm:border-0 max-sm:bg-transparent';

/**
 * Anterior e Próximo. `previous`/`next`: { key, name } ou null; sem nenhum dos dois, nada aparece.
 * `compact`: só "‹" e "›", com o nome da ação no aria-label e no title.
 */
export function RecordNav({ previous, next, onNavigate, compact = false }) {
  if (!previous && !next) return null;
  if (compact) {
    return (
      <>
        <button type="button" onClick={() => onNavigate(previous.key)} disabled={!previous} aria-label="Anterior" title={previous ? `Anterior: ${previous.name}` : 'Anterior'} className={NAV_ICON_BUTTON}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onNavigate(next.key)} disabled={!next} aria-label="Próximo" title={next ? `Próximo: ${next.name}` : 'Próximo'} className={NAV_ICON_BUTTON}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </>
    );
  }
  return (
    <>
      <button type="button" onClick={() => onNavigate(previous.key)} disabled={!previous} title={previous?.name} className={NAV_BUTTON}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Anterior
      </button>
      <button type="button" onClick={() => onNavigate(next.key)} disabled={!next} title={next?.name} className={NAV_BUTTON}>
        Próximo
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </>
  );
}

/** Rodapé do celular com Anterior/Próximo (no sm em diante eles ficam no cabeçalho). */
export function RecordNavFooter(props) {
  if (!props.previous && !props.next) return null;
  return (
    <footer className="sticky bottom-0 z-20 flex shrink-0 gap-2 border-t-[1.5px] border-ink bg-paper px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:hidden">
      <RecordNav {...props} />
    </footer>
  );
}

/**
 * A janela da ficha. `label` ou `labelledBy` nomeiam o diálogo; `initialFocusRef` recebe o foco ao abrir (o fechar,
 * em geral). `previous`/`next`/`onNavigate` ligam ← →. `className` desenha a janela (tamanho, borda, cantos).
 */
export default function RecordModal({
  label, labelledBy, onClose, initialFocusRef, previous = null, next = null, onNavigate, className = '', overlayClassName = '', children,
}) {
  const dialogRef = useRef(null);
  useModalBehavior(onClose, initialFocusRef ?? dialogRef);

  const onKeyDown = (event) => {
    trapFocus(event, dialogRef.current);
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isTypingTarget(event.target) || event.target.closest?.('[data-arrow-keys], [role="tablist"], [role="slider"]')) return;
    const target = event.key === 'ArrowLeft' ? previous : next;
    if (!target) return;
    event.preventDefault();
    onNavigate(target.key);
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-scrim animate-scrim-in motion-reduce:animate-none md:bg-scrim/80 ${overlayClassName}`}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`relative flex flex-col focus:outline-none animate-modal-in motion-reduce:animate-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
