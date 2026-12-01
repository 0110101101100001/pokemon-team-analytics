import { memo } from 'react';
import { COMPARE_LIMIT } from '../../utils/compare';

/**
 * Barra do modo de seleção para comparar (telas de toque, ligado pelo botão "Comparar" da toolbar): fica fixa acima
 * da navegação de baixo, com quantos estão marcados, "Comparar (N)", que abre a comparação de sempre, e "Cancelar",
 * que desmarca e sai do modo.
 */
function CompareSelectionBar({ count, onCompare, onCancel }) {
  return (
    <div
      role="region"
      aria-label="Seleção para comparar"
      className="paper-card fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-2 p-2 shadow-hard animate-fade-in motion-reduce:animate-none sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2"
    >
      <p aria-live="polite" className="min-w-0 flex-1 px-1 font-reading text-sm text-ink-soft">
        {count < 2 ? `Marque de 2 a ${COMPARE_LIMIT} Pokémon` : `${count} de ${COMPARE_LIMIT} marcados`}
      </p>
      <button type="button" onClick={onCancel} className="btn-outline min-h-11 px-3 text-sm">
        Cancelar
      </button>
      <button type="button" onClick={onCompare} disabled={count < 2} className="btn-action h-11 px-4 text-sm">
        Comparar ({count})
      </button>
    </div>
  );
}

export default memo(CompareSelectionBar);
