import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

// Distância mínima até a borda da tela e entre o botão e o popover, em px.
const VIEWPORT_GAP = 12;
const OFFSET = 8;
// Tempo para o mouse sair do botão e entrar no popover sem ele fechar.
const HOVER_CLOSE_MS = 120;

/**
 * Posição fixa do popover: abaixo do botão ou, sem espaço embaixo, acima; na horizontal, alinhado ao botão e
 * empurrado para dentro da tela.
 */
function placement(button, popover) {
  const anchor = button.getBoundingClientRect();
  const { width, height } = popover.getBoundingClientRect();
  const below = anchor.bottom + OFFSET;
  const fitsBelow = below + height <= window.innerHeight - VIEWPORT_GAP;
  const top = fitsBelow ? below : Math.max(VIEWPORT_GAP, anchor.top - OFFSET - height);
  const left = Math.min(Math.max(VIEWPORT_GAP, anchor.left), window.innerWidth - VIEWPORT_GAP - width);
  return { top, left };
}

/**
 * "i" com um aviso curto (`text`), rotulado por `label`. Abre no clique (toque), no foco por teclado e no hover do mouse;
 * Esc e clique fora fecham, e o foco volta ao botão. O clique fixa o aviso até um novo clique, Esc ou clique fora.
 * O aviso é desenhado no <body> (portal, posição fixa): a ficha rola e cortaria qualquer coisa que passasse dela.
 */
function InfoTip({ label, text }) {
  const id = useId();
  const buttonRef = useRef(null);
  const popoverRef = useRef(null);
  const hoverTimer = useRef(0);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState(null);

  const close = useCallback((returnFocus) => {
    clearTimeout(hoverTimer.current);
    setOpen(false);
    setPinned(false);
    setPosition(null);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  const hoverOpen = (event) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(hoverTimer.current);
    setOpen(true);
  };
  const hoverClose = (event) => {
    if (event.pointerType !== 'mouse' || pinned) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  };

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      // A ficha também fecha no Esc: o primeiro Esc é só do aviso.
      event.stopPropagation();
      close(true);
    };
    const onPointer = (event) => {
      if (!buttonRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) close(false);
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open, close]);

  // Posiciona ao abrir e acompanha a rolagem (da ficha ou da página) e o redimensionamento da janela.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const update = () => {
      if (buttonRef.current && popoverRef.current) setPosition(placement(buttonRef.current, popoverRef.current));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (pinned) close(false);
          else {
            setOpen(true);
            setPinned(true);
          }
        }}
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        onFocus={(event) => event.target.matches(':focus-visible') && setOpen(true)}
        onBlur={(event) => !pinned && !popoverRef.current?.contains(event.relatedTarget) && setOpen(false)}
        className="relative -m-1.5 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full after:absolute after:-inset-2 after:content-[''] text-ink-soft transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && createPortal(
        <div
          ref={popoverRef}
          id={id}
          role="note"
          onPointerEnter={hoverOpen}
          onPointerLeave={hoverClose}
          // Até ser medido, fica invisível no canto: a posição certa depende do próprio tamanho.
          style={position ? { top: position.top, left: position.left } : { top: 0, left: 0, visibility: 'hidden' }}
          className="fixed z-[90] w-[min(260px,calc(100vw-24px))] rounded-md border border-line bg-surface px-3 py-2.5 text-left font-reading text-xs leading-relaxed text-ink shadow-[0_4px_14px_color-mix(in_srgb,var(--ink)_14%,transparent)] animate-fade-in motion-reduce:animate-none"
        >
          {text}
        </div>,
        document.body,
      )}
    </>
  );
}

export default memo(InfoTip);
