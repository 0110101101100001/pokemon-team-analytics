import { Suspense, lazy, memo } from 'react';
import { ChevronDown } from 'lucide-react';
import { REFERENCE_GROUP, SECTIONS, sectionHref } from '../../navigation/sections';
import { BrushUnderline, paint } from '../InkDecor';
import { useLazyMenu } from '../ui/useLazyMenu';

// A aba ativa leva a pincelada embaixo do nome, na tinta da própria aba (verde na Pokédex). Alvo de 40px de altura.
const LINK_CLASS = 'relative flex flex-col items-center gap-1 rounded-sm px-1 pb-2 pt-1.5 font-reading transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-pistachio/70 sm:min-h-10 sm:flex-row sm:gap-2 sm:px-3 sm:py-2 xl:px-2 min-[1536px]:px-3';
const stateClass = (active) => (active
  ? 'font-semibold text-header-ink'
  : 'font-medium text-header-ink hover:underline hover:decoration-header-ink/50 hover:underline-offset-[6px]');

const groupSections = SECTIONS.filter((section) => REFERENCE_GROUP.sectionIds.includes(section.id));
const firstOfGroup = groupSections[0]?.id;

/** Uma aba do menu: ícone, rótulo curto até lg e completo dali em diante, e a pincelada da ativa. */
function SectionLink({ section, active, compact }) {
  const { label, shortLabel, icon: Icon, pigment } = section;
  return (
    <a href={sectionHref(section)} aria-label={label} aria-current={active ? 'page' : undefined} data-nav-item={active ? 'active' : ''} className={`${LINK_CLASS} ${stateClass(active)}`}>
      <Icon className="h-4 w-4 shrink-0" style={active ? { color: paint(pigment) } : undefined} aria-hidden="true" />
      <span className={`truncate text-xs leading-none sm:text-[13px] lg:hidden ${compact ? 'sr-only' : ''}`}>{shortLabel}</span>
      <span className="hidden whitespace-nowrap text-[15px] leading-none lg:inline">{label}</span>
      <BrushUnderline color={pigment} active={active} className="inset-x-3 bottom-0.5 h-[4px] w-[calc(100%-1.5rem)]" />
    </a>
  );
}

const loadReferencePanel = () => import('./ReferenceMenuPanel');
const ReferenceMenuPanel = lazy(loadReferencePanel);

/**
 * "Referência": as abas de REFERENCE_GROUP (Times, Calculadora, Liga, Champions, Tipos, Roleta e Quadro) em um menu
 * suspenso (ReferenceMenuPanel, carregado no primeiro uso por useLazyMenu). Com uma das abas do grupo aberta, o
 * botão fica marcado com a tinta dela.
 */
function ReferenceMenu({ activeId }) {
  const { armed, triggerProps } = useLazyMenu(loadReferencePanel);
  const active = groupSections.find((section) => section.id === activeId) ?? null;
  const { icon: Icon, label } = REFERENCE_GROUP;

  const trigger = (open, props) => (
    <button
      // data-nav-item: item do menu principal (o cursor do tema Pokémon Day marca o ativo, theme-fx.css).
      data-nav-item={active ? 'active' : ''}
      className={`${LINK_CLASS} cursor-pointer ${stateClass(Boolean(active))}`}
      {...props}
    >
      <Icon className="h-4 w-4 shrink-0" style={active ? { color: paint(active.pigment) } : undefined} aria-hidden="true" />
      <span className="whitespace-nowrap text-[13px] leading-none lg:text-[15px]">
        {label}
        {active && <span className="sr-only">: {active.label} aberta</span>}
      </span>
      <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      <BrushUnderline color={active?.pigment ?? 'transparent'} active={Boolean(active)} className="inset-x-3 bottom-0.5 h-[4px] w-[calc(100%-1.5rem)]" />
    </button>
  );

  if (!armed) return trigger(false, triggerProps);
  return (
    <Suspense fallback={trigger(false, { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': false })}>
      <ReferenceMenuPanel trigger={(open) => trigger(open, { type: 'button' })} sections={groupSections} activeId={activeId} />
    </Suspense>
  );
}

/**
 * Navegação principal: as abas em texto, a ativa marcada pela pincelada na tinta da seção.
 * No celular é um bloco com os ícones de todas as seções (`compact` esconde os rótulos ao rolar); do sm em diante,
 * as abas de consulta (REFERENCE_GROUP) entram no menu "Referência" para todas caberem sem se espremer.
 */
function SectionTabs({ activeId, compact = false, className = '' }) {
  return (
    <nav aria-label="Seções" className={`relative z-20 flex justify-center ${className}`}>
      <ul className="header-menu-stroke grid w-full grid-cols-9 gap-0.5 sm:hidden">
        {SECTIONS.map((section) => (
          <li key={section.id} className="min-w-0">
            <SectionLink section={section} active={section.id === activeId} compact={compact} />
          </li>
        ))}
      </ul>
      <ul className="header-menu-stroke hidden items-center gap-1 sm:flex xl:gap-0.5 min-[1536px]:gap-1">
        {SECTIONS.map((section) => {
          if (REFERENCE_GROUP.sectionIds.includes(section.id)) {
            return section.id === firstOfGroup ? <li key={REFERENCE_GROUP.id}><ReferenceMenu activeId={activeId} /></li> : null;
          }
          return (
            <li key={section.id} className="min-w-0">
              <SectionLink section={section} active={section.id === activeId} compact={compact} />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default memo(SectionTabs);
