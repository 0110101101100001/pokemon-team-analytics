import { memo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { HEADER_BUTTON_CLASS } from './HeaderControls';

/**
 * Filtros de uma aba no celular: um botão "Filtros" (com o número de filtros ativos) que abre um bottom sheet nas cores
 * do header com os mesmos controles (`children`) que a aba mostra na barra do sm em diante. Os filtros valem na hora,
 * como na barra; "Aplicar" só fecha e "Limpar" (`onClear`) volta tudo ao padrão.
 */
function MobileFilters({ count = 0, onClear, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const titleRef = useRef(null);

  return (
    <>
      <button
        type="button"
        data-toolbar-extra
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={count ? `Filtros (${count} ativos)` : 'Filtros'}
        className={`${HEADER_BUTTON_CLASS} shrink-0 px-3 sm:hidden ${className}`}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        Filtros
        {count > 0 && (
          <span className="rounded-full bg-[color:var(--header-accent-text,var(--paint-pistachio))] px-1.5 font-reading text-xs font-bold tabular-nums text-header">
            {count}
          </span>
        )}
      </button>

      {open && (
        <BottomSheet label="Filtros" onClose={() => setOpen(false)} initialFocusRef={titleRef} className="bg-header text-header-ink">
          <div className="px-4 pb-2">
            <h2 ref={titleRef} tabIndex={-1} className="mb-2 font-serif text-lg font-bold focus:outline-none">Filtros</h2>
            <div className="grid gap-2">{children}</div>
            <div className="mt-4 flex gap-2">
              {onClear && (
                <button type="button" onClick={onClear} disabled={count === 0} className={`${HEADER_BUTTON_CLASS} flex-1 disabled:cursor-not-allowed disabled:opacity-50`}>
                  Limpar
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} className={`${HEADER_BUTTON_CLASS} flex-1 border-paint-pistachio font-semibold`}>
                Aplicar
              </button>
            </div>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

export default memo(MobileFilters);
