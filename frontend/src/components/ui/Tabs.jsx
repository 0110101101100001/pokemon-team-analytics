import { forwardRef } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { BrushUnderline } from '../InkDecor';

/*
  Abas do site, sobre o Radix Tabs: ← → (e Home/End) andam e ativam a aba, e só a aba ativa entra no Tab do
  teclado. Cada tela continua desenhando as suas abas e os seus painéis; aqui fica só o comportamento.

  TabBar é a lista (o Root do Radix com o List dentro); Tab, uma aba. `activationMode="manual"`: as setas só
  movem o foco, e Enter, Espaço ou o clique ativam (quando ativar faz mais do que trocar o painel).
  Os painéis ficam onde cada tela já os desenha: passe `panelId` à aba quando houver um painel com esse id
  (aria-controls); sem ele, a aba não aponta para nada, em vez de apontar para um painel que não existe.
*/

export const TabBar = forwardRef(function TabBar(
  { value, onChange, label, className = '', orientation = 'horizontal', activationMode = 'automatic', listProps, children },
  ref,
) {
  return (
    <RadixTabs.Root value={value} onValueChange={onChange} orientation={orientation} activationMode={activationMode} asChild>
      <RadixTabs.List ref={ref} aria-label={label} className={className} {...listProps}>
        {children}
      </RadixTabs.List>
    </RadixTabs.Root>
  );
});

export const Tab = forwardRef(function Tab({ value, panelId, className = '', children, ...props }, ref) {
  return (
    <RadixTabs.Trigger ref={ref} value={value} aria-controls={panelId} className={className} {...props}>
      {children}
    </RadixTabs.Trigger>
  );
});

const UNDERLINE_SIZES = {
  md: { tab: 'h-9 text-[15px]', mark: '-bottom-1' },
  sm: { tab: 'h-8 text-sm', mark: '-bottom-0.5' },
};

/**
 * Abas com a pincelada embaixo da ativa (Golpes, áreas da Pokédex regional, favoritos/vistos/builds do time).
 * `items`: [{ value, label, count }]; `count` maior que zero aparece ao lado do nome.
 */
export function UnderlineTabs({ items, value, onChange, label, size = 'md', className = '' }) {
  const sizes = UNDERLINE_SIZES[size];
  return (
    <TabBar value={value} onChange={onChange} label={label} className={`inline-flex flex-wrap gap-1 border-b-[1.5px] border-ink/70 ${className}`}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <Tab
            key={item.value}
            value={item.value}
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3 font-reading transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${sizes.tab} ${
              selected ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {item.label}
            {item.count > 0 && <span className="font-reading text-xs tabular-nums text-ink-soft">{item.count}</span>}
            <BrushUnderline color="var(--accent)" active={selected} className={`inset-x-2 h-[5px] w-[calc(100%-1rem)] ${sizes.mark}`} />
          </Tab>
        );
      })}
    </TabBar>
  );
}
