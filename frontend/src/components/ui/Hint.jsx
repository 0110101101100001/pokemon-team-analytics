import { useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';

// Quanto segurar o dedo (ms) para abrir a dica de um botão de ação.
const LONG_PRESS_MS = 450;

/**
 * Dica que também chega ao celular, no lugar do `title` (que só aparece ao passar o mouse). Radix Popover.
 *
 * - Em texto, selos, cabeçalhos e marcas (o padrão): tocar abre e fecha; o mouse e o foco do teclado também abrem.
 * - Em botões de ação (`action`), o toque é da ação: a dica abre no mouse, no foco do teclado e ao segurar o dedo,
 *   e o toque longo não dispara a ação.
 * - Em um botão desativado (`disabled`): o botão não recebe toque nem foco, então um span em volta dele é o gatilho
 *   (toque, mouse e teclado), para o motivo de ele estar desativado chegar a quem tenta usá-lo.
 *
 * `content`: o texto (sem ele, só o filho). `children`: um único elemento, que vira o gatilho.
 */
export default function Hint({ content, action = false, disabled = false, side = 'top', className = '', children }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const longPressed = useRef(false);
  if (!content) return children;

  const mouse = (event) => event.pointerType === 'mouse';
  const handlers = {
    onPointerEnter: (event) => mouse(event) && setOpen(true),
    onPointerLeave: (event) => mouse(event) && setOpen(false),
    onFocus: (event) => event.currentTarget.matches(':focus-visible') && setOpen(true),
    onBlur: () => setOpen(false),
  };
  if (action && !disabled) {
    Object.assign(handlers, {
      onPointerDown: (event) => {
        if (mouse(event)) return;
        longPressed.current = false;
        timer.current = setTimeout(() => {
          longPressed.current = true;
          setOpen(true);
        }, LONG_PRESS_MS);
      },
      onPointerUp: () => clearTimeout(timer.current),
      onPointerCancel: () => clearTimeout(timer.current),
      onClickCapture: (event) => {
        if (!longPressed.current) return;
        longPressed.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
      onContextMenu: (event) => longPressed.current && event.preventDefault(),
    });
  }

  const Trigger = action && !disabled ? Popover.Anchor : Popover.Trigger;
  const trigger = disabled
    ? <span tabIndex={0} className={`inline-flex cursor-help rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt [&>*]:pointer-events-none ${className}`}>{children}</span>
    : children;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Trigger asChild {...(disabled ? { onPointerEnter: handlers.onPointerEnter, onPointerLeave: handlers.onPointerLeave } : handlers)}>{trigger}</Trigger>
      <Popover.Portal>
        <Popover.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="z-[95] max-w-[min(18rem,calc(100vw-1rem))] rounded-sm border-[1.5px] border-ink bg-surface px-2.5 py-1.5 font-reading text-xs leading-snug text-ink shadow-hard-sm focus:outline-none"
        >
          {content}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
