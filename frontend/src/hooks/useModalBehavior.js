import { useEffect, useRef } from 'react';

// Modais abertos, do mais antigo ao do topo: o Esc fecha só o de cima (um golpe aberto dentro da ficha).
const openModals = [];

/**
 * Comportamento comum dos modais enquanto montados: Esc fecha, a página não rola,
 * o foco vai para `initialFocusRef` e volta ao elemento de origem ao fechar.
 */
export function useModalBehavior(onClose, initialFocusRef) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const token = {};
    openModals.push(token);
    const previousFocus = document.activeElement;
    initialFocusRef?.current?.focus();

    const handleKey = (e) => {
      if (e.key !== 'Escape' || openModals.at(-1) !== token) return;
      e.stopPropagation();
      onCloseRef.current();
    };
    window.addEventListener('keydown', handleKey);

    const { style } = document.body;
    const previous = { overflow: style.overflow, paddingRight: style.paddingRight };
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = 'hidden';
    // Compensa a barra de rolagem que some, para a página não deslocar para o lado.
    if (scrollbarWidth > 0) style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      openModals.splice(openModals.indexOf(token), 1);
      window.removeEventListener('keydown', handleKey);
      style.overflow = previous.overflow;
      style.paddingRight = previous.paddingRight;
      previousFocus?.focus?.();
    };
  }, [initialFocusRef]);
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';

/** Mantém o Tab dentro do modal: do último volta ao primeiro, e vice-versa. Use no onKeyDown do diálogo. */
export function trapFocus(event, container) {
  if (event.key !== 'Tab' || !container) return;
  const items = [...container.querySelectorAll(FOCUSABLE)].filter((node) => node.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
