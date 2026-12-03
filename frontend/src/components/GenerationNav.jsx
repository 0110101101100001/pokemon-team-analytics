import { memo, useEffect, useRef, useState } from 'react';
import { useHeaderHeight } from './layout/headerHeight';
import { GENERATIONS } from '../utils/filters';

// "1ª geração · Kanto" → { generation: 1, short: '1ª', name: 'Kanto' }, uma vez só.
export const GENERATION_SECTIONS = GENERATIONS.map(({ value, label }) => ({
  generation: Number(value), short: `${value}ª`, name: label.split(' · ')[1],
}));

// Altura da barra: 44px no celular (área de toque), 40px do sm em diante. No desktop a borda rasgada do header fica
// entre a barra de cima e a toolbar, então nada cobre a barra quando ela gruda.
export function jumpBarHeight() {
  if (typeof window === 'undefined' || !window.matchMedia) return 40;
  return window.matchMedia('(max-width: 639px)').matches ? 44 : 40;
}

/** Rola até o elemento com o mesmo cuidado em todas as listas: suave, a não ser com movimento reduzido. */
export function scrollToElement(element) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  element?.querySelector('button')?.focus({ preventScroll: true });
}

/**
 * Se a barra está presa sob o header. Sem medir na rolagem: um IntersectionObserver com o topo da área recuado 1px
 * abaixo do header vê a barra "cortada" só enquanto ela está grudada ali. Refeito quando o header muda de altura.
 */
function useStuck() {
  const ref = useRef(null);
  const headerHeight = useHeaderHeight();
  const [value, setValue] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setValue(entry.intersectionRatio < 1 && entry.boundingClientRect.top <= headerHeight + 1),
      { rootMargin: `-${headerHeight + 1}px 0px 0px 0px`, threshold: [1] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [headerHeight]);
  return { ref, value };
}

/**
 * Barra de gerações, a mesma na Pokédex e em Rumo à Liga: fixa logo abaixo do header, 9 segmentos, cada um rola até
 * a primeira parte da lista daquela geração. A geração no topo da tela fica destacada (--accent), as já passadas ficam
 * preenchidas (--border-strong) e as próximas, neutras (--border). À esquerda, abaixo do md, "4/9 · Sinnoh"; do md em
 * diante os segmentos já têm o nome da região e o rótulo fica só para leitores de tela.
 * Gerações sem nada na lista ficam desabilitadas (aria-disabled), no lugar, para os 9 segmentos baterem entre as telas.
 * Abaixo do md os segmentos mostram só o número. Do lg em diante o fundo vai de ponta a ponta da tela
 * (.generation-bar, index.css). A rolagem suave (e o respeito ao prefers-reduced-motion) fica com quem trata `onSelect`.
 * `available`: Set das gerações presentes; `current`: a geração no topo; `currentName`: o nome no rótulo (padrão: a
 * região da geração; a Liga passa a região do topo, como Hisui na 8ª); `onSelect(generation)`.
 */
function GenerationNav({ available, current, currentName, onSelect }) {
  const stuck = useStuck();
  const active = GENERATION_SECTIONS.find((section) => section.generation === current) ?? GENERATION_SECTIONS[0];

  return (
    <nav
      ref={stuck.ref}
      aria-label="Gerações"
      data-stuck={stuck.value || undefined}
      className="generation-bar sticky z-30 -mx-4 mb-2 flex h-11 items-center gap-3 border-b border-line bg-[color:var(--bar-bg)] px-4 sm:-mx-6 sm:mb-3 sm:h-10 sm:px-6 lg:mx-0 lg:border-b-0 lg:bg-transparent lg:px-0"
      style={{ top: 'var(--app-header-h, 160px)' }}
    >
      <p aria-live="polite" className="w-[6.25rem] shrink-0 truncate text-[13px] text-ink-soft sm:w-44 sm:text-sm md:sr-only">
        <span className="sr-only sm:not-sr-only">Geração </span>
        <span className="font-mono font-semibold tabular-nums text-ink">{active.generation}</span>
        <span className="sm:hidden">/{GENERATION_SECTIONS.length}</span>
        <span className="hidden sm:inline"> de {GENERATION_SECTIONS.length}</span>
        <span className="font-semibold text-ink"> · {currentName ?? active.name}</span>
      </p>
      <ol className="flex min-w-0 flex-1 items-stretch gap-1">
        {GENERATION_SECTIONS.map(({ generation, short, name }) => {
          const state = generation === current ? 'current' : generation < current ? 'past' : 'next';
          const disabled = !available.has(generation);
          const label = `${short} · ${name}${disabled ? ' (sem itens nesta lista)' : ''}`;
          return (
            <li key={generation} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => !disabled && onSelect(generation)}
                aria-disabled={disabled || undefined}
                aria-label={label}
                aria-current={state === 'current' ? 'true' : undefined}
                title={label}
                className={`group flex h-11 w-full cursor-pointer flex-col sm:h-8 items-center justify-end gap-1 rounded-sm px-0.5 pb-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text aria-disabled:cursor-default aria-disabled:opacity-40 ${
                  state === 'current' ? 'text-ink' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <span className={`w-full truncate text-center font-reading text-[13px] leading-none ${state === 'current' ? 'font-bold' : ''}`}>
                  <span className="md:hidden">{generation}</span>
                  <span className="hidden md:inline">{name}</span>
                </span>
                {/* Desabilitada: traço tracejado, não só mais clara (a cor nunca é o único sinal). */}
                <span
                  aria-hidden="true"
                  className={`block w-full rounded-full transition-colors ${
                    disabled
                      ? 'h-0 rounded-none border-t-2 border-dashed border-[color:var(--bar-segment)]'
                      : state === 'current'
                        ? 'h-1.5 bg-accent'
                        : state === 'past'
                          ? 'h-1 bg-[color:var(--bar-segment-past)]'
                          : 'h-1 bg-[color:var(--bar-segment)] group-hover:bg-[color:var(--bar-segment-past)]'
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default memo(GenerationNav);
