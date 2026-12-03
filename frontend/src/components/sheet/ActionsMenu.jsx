import { useEffect, useId, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

/**
 * Menu "…" da ficha: um dropdown simples com ações secundárias. Fecha ao clicar fora, com Esc (sem fechar a ficha
 * junto) e depois de escolher um item. `items`: [{ key, label, icon, pressed, disabled, hint, className, onSelect }];
 * `className` de um item permite escondê-lo onde a ação já aparece como botão (ex.: 'lg:hidden').
 */
export default function ActionsMenu({ items, buttonClassName, label = 'Mais ações' }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    // Na captura da janela: o Esc fecha só o menu, antes de chegar ao listener que fecha a ficha.
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    rootRef.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        title={label}
        className={buttonClassName}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          // Setas ↑ ↓ andam pelos itens; ← → ficam com o menu, sem trocar de Pokémon por trás dele.
          data-arrow-keys
          onKeyDown={(event) => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const buttons = [...event.currentTarget.querySelectorAll('[role="menuitem"]:not(:disabled)')]
              .filter((button) => button.offsetParent !== null);
            const index = buttons.indexOf(document.activeElement);
            const next = buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length];
            next?.focus();
          }}
          className="absolute right-0 top-full z-40 mt-1 min-w-48 rounded-sm border-[1.5px] border-ink bg-paper py-1 shadow-hard-sm"
        >
          {items.map(({ key, label: itemLabel, icon: Icon, pressed, disabled, hint, className = '', onSelect }) => (
            <button
              key={key}
              type="button"
              role="menuitem"
              disabled={disabled}
              aria-pressed={pressed}
              title={hint}
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
                onSelect();
              }}
              className={`flex h-9 w-full cursor-pointer items-center gap-2 px-3 text-left font-reading text-sm text-ink transition-colors hover:bg-paper-2 focus:bg-paper-2 focus:outline-none disabled:cursor-default disabled:opacity-50 ${pressed ? 'font-semibold' : ''} ${className}`}
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
