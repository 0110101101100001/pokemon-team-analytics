import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Tab, TabBar } from '../ui/Tabs';

// Largura do esmaecido na borda que ainda tem abas escondidas.
const FADE = '28px';

const maskFor = ({ start, end }) => {
  if (!start && !end) return undefined;
  const left = start ? `transparent, #000 ${FADE}` : '#000';
  const right = end ? `#000 calc(100% - ${FADE}), transparent` : '#000';
  return `linear-gradient(to right, ${left}, ${right})`;
};

/**
 * Abas da ficha e da calculadora no celular (tablist). No celular ficam em uma faixa que rola na horizontal, presa logo
 * abaixo da barra de topo, com a borda esmaecida do lado que ainda tem abas; a aba ativa sempre rola para dentro da
 * faixa. Setas, Home e End trocam de aba (Radix Tabs). `renderMark(active)` desenha o traço da aba ativa. `shrink-0`: em uma coluna
 * flex de altura fixa (a ficha no celular), uma faixa com overflow teria altura mínima zero e seria espremida.
 */
function SheetTabs({ tabs, active, onChange, renderMark, label = 'Seções do Pokémon', className = '' }) {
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

  // A aba ativa vai para o meio da faixa, só na horizontal: scrollIntoView também rolaria a página até a faixa quando
  // ela está fora da tela (na calculadora, as abas ficam abaixo do resultado).
  useEffect(() => {
    const list = listRef.current;
    const tab = tabRefs.current.get(active);
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    const listBox = list.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    list.scrollLeft += tabBox.left + tabBox.width / 2 - (listBox.left + listBox.width / 2);
  }, [active]);

  const mask = maskFor(overflow);

  return (
    <TabBar
      ref={listRef}
      value={active}
      onChange={onChange}
      label={label}
      listProps={{ onScroll: measure, style: mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined }}
      className={`relative flex shrink-0 snap-x snap-proximity gap-0.5 overflow-x-auto whitespace-nowrap px-2 [scrollbar-width:none] sm:gap-1 sm:px-5 [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {tabs.map(({ value, label: tabLabel }) => {
        const selected = active === value;
        return (
          <Tab
            key={value}
            ref={(node) => (node ? tabRefs.current.set(value, node) : tabRefs.current.delete(value))}
            value={value}
            className={`relative inline-flex min-h-11 shrink-0 cursor-pointer snap-start items-center justify-center gap-1.5 px-2.5 pb-3 pt-2.5 max-sm:flex-1 font-reading text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt sm:min-h-0 sm:px-3 ${
              selected ? 'text-ink' : 'text-brown/80 hover:text-ink'
            }`}
          >
            {tabLabel}
            {renderMark(selected)}
          </Tab>
        );
      })}
    </TabBar>
  );
}

export default memo(SheetTabs);
