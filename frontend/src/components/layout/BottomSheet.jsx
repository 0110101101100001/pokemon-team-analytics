import { memo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { trapFocus, useModalBehavior } from '../../hooks/useModalBehavior';

// Quanto arrastar para baixo (px) fecha o sheet.
const DRAG_CLOSE_PX = 80;

/**
 * Bottom sheet do celular: sobe da borda de baixo sobre um fundo escurecido. Esc, clique fora e arrastar a alça
 * para baixo fecham; o foco vai para `initialFocusRef`, fica preso no sheet e volta ao elemento que o abriu
 * (useModalBehavior). `className` pinta o sheet (o padrão é a superfície do tema).
 */
function BottomSheet({ label, onClose, initialFocusRef, className = 'bg-surface text-ink', children }) {
  const sheetRef = useRef(null);
  const drag = useRef(null);
  const [offset, setOffset] = useState(0);
  useModalBehavior(onClose, initialFocusRef ?? sheetRef);

  const onPointerDown = (event) => {
    // Captura: o dedo sai da alça ao arrastar, e os movimentos precisam continuar chegando a ela.
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { y: event.clientY, id: event.pointerId };
  };
  const onPointerMove = (event) => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    setOffset(Math.max(0, event.clientY - drag.current.y));
  };
  const onPointerEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    if (offset > DRAG_CLOSE_PX) onClose();
    else setOffset(0);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end bg-scrim animate-fade-in motion-reduce:animate-none"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={(event) => trapFocus(event, sheetRef.current)}
        style={offset ? { transform: `translateY(${offset}px)` } : undefined}
        className={`flex max-h-[85dvh] w-full flex-col rounded-t-[10px] border-t-[1.5px] border-ink pb-[calc(0.5rem+env(safe-area-inset-bottom))] font-reading shadow-panel animate-sheet-up focus:outline-none motion-reduce:animate-none ${className}`}
      >
        {/* Alça de arrasto: só ela captura o gesto, para não brigar com o toque nos itens nem com a rolagem. */}
        <div
          aria-hidden="true"
          className="flex h-7 shrink-0 touch-none cursor-grab items-center justify-center"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <span className="h-1 w-10 rounded-full bg-current opacity-25" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(BottomSheet);
