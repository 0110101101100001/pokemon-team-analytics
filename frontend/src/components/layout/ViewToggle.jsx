import { LayoutGrid, List } from 'lucide-react';
import { BrushUnderline } from '../InkDecor';
import { VIEWS } from '../../utils/pokedexView';

const VIEW_ICONS = { grid: LayoutGrid, list: List };

/** Grade ou Lista: dois botões com ícone e aria-pressed, no traço dos botões do header. */
export default function ViewToggle({ value, onChange, className = '' }) {
  return (
    <div role="group" aria-label="Visualização" className={`flex shrink-0 overflow-hidden rounded-sm bg-header-solid ring-[1.5px] ring-inset ring-[color:var(--control-border)] max-sm:h-11 sm:h-10 lg:h-11 sm:border-[1.5px] sm:border-[color:var(--control-border)] sm:ring-0 ${className}`}>
      {VIEWS.map((option) => {
        const Icon = VIEW_ICONS[option.value];
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={`relative inline-flex flex-1 cursor-pointer items-center justify-center text-header-ink sm:flex-none transition-colors focus:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-pistachio/70 sm:w-10 lg:w-11 ${
              selected ? 'bg-header-ink/20' : 'hover:bg-header-ink/10'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={selected ? 2.5 : 2} aria-hidden="true" />
            <BrushUnderline color="var(--header-underline)" active={selected} className="inset-x-2 bottom-0.5 h-[3px] w-[calc(100%-1rem)]" />
          </button>
        );
      })}
    </div>
  );
}
