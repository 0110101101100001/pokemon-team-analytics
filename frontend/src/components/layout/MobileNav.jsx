import { memo, useState } from 'react';
import { Info, MoreHorizontal, Search } from 'lucide-react';
import SheetMoreMenu from '../sheet/SheetMoreMenu';
import { SECTIONS, sectionHref } from '../../navigation/sections';

// Na barra: as quatro seções de uso; as de consulta (e o Sobre) ficam no "Mais".
const BAR_IDS = ['pokedex', 'teamBuilder', 'damageCalculator', 'trainers'];
const BAR = BAR_IDS.map((id) => SECTIONS.find((section) => section.id === id));
const MORE = SECTIONS.filter((section) => !BAR_IDS.includes(section.id));

const ITEM_CLASS =
  'relative flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 font-reading text-xs leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent';

/**
 * Navegação principal no celular (abaixo de sm): barra fixa embaixo com Pokédex, Times, Calculadora, Liga e "Mais",
 * que abre um bottom sheet com a busca do site, Golpes, Habilidades, Itens, Tipos, Roleta e Sobre. A seção ativa fica na cor de destaque.
 * Some enquanto um campo de texto está em foco (index.css, .mobile-nav), para não cobrir o teclado.
 */
function MobileNav({ activeId, onOpenAbout, onOpenSearch }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE.some((section) => section.id === activeId);

  const items = [
    { key: 'search', label: 'Buscar no site', icon: Search, onSelect: onOpenSearch },
    ...MORE.map((section) => ({
      key: section.id,
      label: section.label,
      icon: section.icon,
      current: section.id === activeId,
      onSelect: () => { window.location.hash = sectionHref(section); },
    })),
    { key: 'about', label: 'Sobre a Smearglepedia', icon: Info, onSelect: onOpenAbout },
  ];

  return (
    <>
      <nav
        aria-label="Seções"
        className="mobile-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <ul className="flex">
          {BAR.map((section) => {
            const active = section.id === activeId;
            const Icon = section.icon;
            return (
              <li key={section.id} className="flex min-w-0 flex-1">
                <a href={sectionHref(section)} aria-current={active ? 'page' : undefined} className={`${ITEM_CLASS} ${active ? 'font-semibold text-accent-text' : 'text-ink-soft'}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {section.label}
                  {active && <span aria-hidden="true" className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-accent" />}
                </a>
              </li>
            );
          })}
          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={(event) => {
                event.currentTarget.focus();
                setMoreOpen(true);
              }}
              className={`${ITEM_CLASS} ${moreActive ? 'font-semibold text-accent-text' : 'text-ink-soft'}`}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              Mais
              {moreActive && <span aria-hidden="true" className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-accent" />}
            </button>
          </li>
        </ul>
      </nav>
      {moreOpen && <SheetMoreMenu label="Mais seções" items={items} onClose={() => setMoreOpen(false)} />}
    </>
  );
}

export default memo(MobileNav);
