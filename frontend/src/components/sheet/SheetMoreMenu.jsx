import { memo, useRef } from 'react';
import BottomSheet from '../layout/BottomSheet';

/**
 * Menu de ações em bottom sheet (celular). Cada item tem ícone e texto (`items`: { key, label, icon, onSelect,
 * disabled, pressed, current, hint }). Escolher um item fecha o menu antes da ação; `current` marca o item da página
 * aberta com a cor de destaque.
 */
function SheetMoreMenu({ items, onClose, label = 'Mais ações' }) {
  const firstRef = useRef(null);
  return (
    <BottomSheet label={label} onClose={onClose} initialFocusRef={firstRef}>
      <ul className="px-2">
        {items.map(({ key, label: text, icon: Icon, onSelect, disabled, pressed, current, hint }, index) => (
          <li key={key}>
            <button
              ref={index === 0 ? firstRef : undefined}
              type="button"
              disabled={disabled}
              aria-pressed={pressed}
              aria-current={current ? 'page' : undefined}
              onClick={() => {
                onClose();
                onSelect();
              }}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[15px] transition-colors hover:bg-ink/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${
                current ? 'font-semibold text-accent-text' : 'text-ink'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${pressed || current ? 'text-accent-text' : 'text-ink-soft'}`} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {text}
                {hint && <span className="block text-xs font-normal text-ink-soft">{hint}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}

export default memo(SheetMoreMenu);
