import { useEffect, useRef, useSyncExternalStore } from 'react';
import { matchesMedia } from '../../hooks/useMediaQuery';

// Altura do header fixo, que muda quando ele recolhe ao rolar ou quando a seção desenha filtros nele.
// Fica em uma variável CSS (--app-header-h, para o que gruda logo abaixo dele) e em um estado lido pelo JS
// (a margem dos saltos da grade, para o card de destino não parar debaixo do header).
const FALLBACK = 160;
let height = FALLBACK;
const listeners = new Set();

function publish(next) {
  const rounded = Math.round(next);
  if (rounded === height) return;
  height = rounded;
  document.documentElement.style.setProperty('--app-header-h', `${rounded}px`);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getHeaderHeight = () => height;
export const useHeaderHeight = () => useSyncExternalStore(subscribe, getHeaderHeight, () => FALLBACK);

/**
 * Mede o header (ResizeObserver: sem trabalho na rolagem) e publica a altura. O header é fixo: a altura aberta vira
 * a reserva (--app-header-reserve) que ocupa o lugar dele no documento, e só muda com o header aberto. Assim o
 * recolher ao rolar não muda a altura da página nem empurra a rolagem.
 */
export function useMeasureHeader(ref, collapsed, expectsToolbar = false) {
  // Lido no callback do observer, que roda logo depois do commit: um efeito ainda não teria o valor novo.
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;
  const expectsToolbarRef = useRef(expectsToolbar);
  expectsToolbarRef.current = expectsToolbar;
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = (next) => {
      publish(next);
      // Seção com filtros cujo código ainda carrega: o header está sem eles, e a reserva fica no valor de antes.
      const waiting = expectsToolbarRef.current && !node.querySelector('[data-toolbar-slot]')?.childElementCount;
      if (!collapsedRef.current && !waiting) document.documentElement.style.setProperty('--app-header-reserve', `${Math.round(next)}px`);
    };
    update(node.getBoundingClientRect().height);
    const observer = new ResizeObserver(([entry]) => update(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height));
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);

  // Ao abrir, o header pode já ter mudado de altura enquanto estava recolhido (ex.: rolou a Pokédex e foi para a
  // Roleta, que não tem filtros): o observer não dispara de novo, então a reserva é refeita aqui com a altura atual.
  useEffect(() => {
    const node = ref.current;
    if (!node || collapsed) return;
    const waiting = expectsToolbar && !node.querySelector('[data-toolbar-slot]')?.childElementCount;
    if (!waiting) document.documentElement.style.setProperty('--app-header-reserve', `${Math.round(node.getBoundingClientRect().height)}px`);
  }, [ref, collapsed, expectsToolbar]);
}

// Altura esperada do header aberto em cada seção (medida em 375px e em 1280px), para a reserva começar certa antes
// da primeira medida: sem ela, a página desce ou sobe quando o header termina de montar.
const PHONE_ESTIMATE = { pokedex: 137, items: 137, moves: 91, abilities: 91, trainers: 91 };
const WIDE_ESTIMATE = { pokedex: 136, items: 136, moves: 136, abilities: 136, trainers: 136 };

/** Só no primeiro carregamento (a variável ainda não existe): põe na reserva a altura esperada da seção. */
export function seedHeaderReserve(sectionId) {
  const root = document.documentElement;
  if (root.style.getPropertyValue('--app-header-reserve')) return;
  const phone = matchesMedia('(max-width: 639px)');
  const estimate = phone ? PHONE_ESTIMATE[sectionId] ?? 42 : WIDE_ESTIMATE[sectionId] ?? 60;
  root.style.setProperty('--app-header-reserve', `${estimate}px`);
}
