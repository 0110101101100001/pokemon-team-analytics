import { useSyncExternalStore } from 'react';

/*
  O encaixe das decorações dos temas no título da página (SectionHeading). Ao contrário dos do header, que nunca saem da
  tela, ele é outro a cada seção: o React avisa aqui quando um entra ou sai, e o ThemeFx acompanha.
*/
const listeners = new Set();
let slot = null;

/** Para o `ref` do encaixe: recebe o elemento ao montar e null ao desmontar. */
export function setHeadingSlot(node) {
  slot = node;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useHeadingSlot = () => useSyncExternalStore(subscribe, () => slot, () => null);
