import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Largura do esmaecido na borda que ainda tem abas escondidas.
const FADE = '28px';

const maskFor = ({ start, end }) => {
  if (!start && !end) return undefined;
  const left = start ? `transparent, #000 ${FADE}` : '#000';
  const right = end ? `#000 calc(100% - ${FADE}), transparent` : '#000';
  return `linear-gradient(to right, ${left}, ${right})`;
};

/**
 * Abas da ficha (tablist). No celular ficam em uma faixa que rola na horizontal, presa logo abaixo da barra de topo,
 * com a borda esmaecida do lado que ainda tem abas; a aba ativa sempre rola para dentro da vista. Setas, Home e End
 * trocam de aba. `renderMark(active)` desenha o traço da aba ativa. `shrink-0`: em uma coluna flex de altura fixa (a ficha
 * no celular), uma faixa com overflow teria altura mínima zero e seria espremida.
 */
function SheetTabs({ tabs, active, onChange, renderMark, className = '' }) {
  const listRef = useRef(null);
  const tabRefs = useRef(new Map());
  const [overflow, setOverflow] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const start = list.scrollLeft > 1;
    const end = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
    setOverflow((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    tabRefs.current.get(active)?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [active]);

  const handleKeys = (event) => {
    const index = tabs.findIndex((tab) => tab.value === active);
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onChange(tabs[target].value);
    tabRefs.current.get(tabs[target].value)?.focus();
  };

  const mask = maskFor(overflow);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Seções do Pokémon"
      onKeyDown={handleKeys}
      onScroll={measure}
      style={mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined}
      className={`flex shrink-0 snap-x snap-proximity gap-0.5 overflow-x-auto whitespace-nowrap px-2 [scrollbar-width:none] sm:gap-1 sm:px-5 [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {tabs.map(({ value, label, icon: Icon }) => {
        const selected = active === value;
        return (
          <button
            key={value}
            ref={(node) => (node ? tabRefs.current.set(value, node) : tabRefs.current.delete(value))}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(value)}
            className={`relative inline-flex min-h-11 shrink-0 cursor-pointer snap-start items-center justify-center gap-1.5 px-2.5 pb-3 pt-2.5 max-sm:flex-1 font-reading text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt sm:min-h-0 sm:px-3 ${
              selected ? 'text-ink' : 'text-brown/80 hover:text-ink'
            }`}
          >
            <Icon className={`hidden h-3.5 w-3.5 sm:block ${selected ? 'text-olive-ink' : ''}`} aria-hidden="true" />
            {label}
            {renderMark(selected)}
          </button>
        );
      })}
    </div>
  );
}

export default memo(SheetTabs);
