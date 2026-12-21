import { useState } from 'react';

const OPEN_KEYS = new Set(['Enter', ' ', 'ArrowDown']);

/**
 * Menu do header que só carrega o Radix DropdownMenu quando é usado, para ele ficar fora do pacote inicial.
 * Antes disso, o gatilho é um botão comum com estes `triggerProps`: passar o mouse ou focar já baixa o menu
 * (`load`), e o primeiro toque, clique, Enter, Espaço ou ↓ arma o menu (`armed`), que monta já aberto no lugar.
 */
export function useLazyMenu(load) {
  const [armed, setArmed] = useState(false);
  const arm = (event) => {
    event.preventDefault();
    load();
    setArmed(true);
  };
  const triggerProps = {
    type: 'button',
    'aria-haspopup': 'menu',
    'aria-expanded': false,
    onPointerEnter: load,
    onFocus: load,
    // Como o gatilho do Radix: abre no pointerdown com o botão principal, sem Ctrl.
    onPointerDown: (event) => { if (event.button === 0 && !event.ctrlKey) arm(event); },
    onKeyDown: (event) => { if (OPEN_KEYS.has(event.key)) arm(event); },
  };
  return { armed, triggerProps };
}
