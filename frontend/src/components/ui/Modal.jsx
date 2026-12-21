import { forwardRef, useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';

/*
  Janela modal do site inteiro, sobre o Radix Dialog: Esc fecha só a de cima (uma janela aberta dentro de outra),
  o clique fora fecha, o Tab não sai dela, a página atrás não rola, o resto da página fica escondido do leitor de
  tela e o foco volta ao elemento que a abriu.

  O fundo (`overlayClassName`) envolve a janela e a centraliza, como antes; `className` desenha a janela.
  `label` nomeia a janela sem título visível; `labelledBy` aponta para o título que ela já mostra.
  `initialFocusRef` recebe o foco ao abrir; sem ele, a própria janela. Ao fechar, o foco volta a `returnFocusRef`
  ou, sem ele, a quem tinha o foco quando a janela abriu.
*/

// Os avisos do pé da tela (Toast) ficam por cima das janelas e continuam clicáveis: tocar neles não fecha a janela.
const keepOpen = (event) => {
  if (event.target instanceof Element && event.target.closest('[data-over-modal]')) event.preventDefault();
};

const Modal = forwardRef(function Modal(
  { onClose, label, labelledBy, initialFocusRef, returnFocusRef, overlayClassName = '', className = '', children, ...contentProps },
  ref,
) {
  // Sem um Dialog.Trigger, o Radix não sabe quem abriu a janela: guardamos o foco de quando ela nasceu.
  const [opener] = useState(() => document.activeElement);
  // O Radix esconde do leitor de tela tudo fora da janela; os avisos continuam audíveis. (Roda depois do efeito
  // do Dialog.Content, que é filho, então desfaz o aria-hidden que ele acabou de pôr.)
  useEffect(() => {
    document.querySelectorAll('[data-over-modal]').forEach((element) => element.removeAttribute('aria-hidden'));
  }, []);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClassName}>
          <Dialog.Content
            ref={ref}
            tabIndex={-1}
            aria-describedby={undefined}
            aria-labelledby={labelledBy}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              (initialFocusRef?.current ?? event.currentTarget)?.focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const target = returnFocusRef?.current ?? opener;
              if (target instanceof HTMLElement && target.isConnected) target.focus({ preventScroll: true });
            }}
            onPointerDownOutside={keepOpen}
            onFocusOutside={keepOpen}
            className={`focus:outline-none ${className}`}
            {...contentProps}
          >
            {/* O Radix pede um Dialog.Title: com `labelledBy` o título visível é que nomeia, e este fica vazio. */}
            {label ? <Dialog.Title className="sr-only">{label}</Dialog.Title> : <Dialog.Title hidden />}
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
});

export default Modal;
