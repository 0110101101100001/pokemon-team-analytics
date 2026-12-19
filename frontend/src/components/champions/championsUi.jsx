import { thumbnailSpriteUrl } from '../../services/api';
import { TYPE_INK } from '../PokemonTypeBadge';
import TypeIcon from '../types/TypeIcon';
import { useTypeNames } from '../../i18n/typeLanguage';
import { formatPercent } from '../../utils/formatPercent';

// Peças da página Champions e do modo Champions da ficha: bordas de 1px na cor neutra, sem sombra, números na fonte
// do corpo com algarismos tabulares.

export const NUM = 'font-reading tabular-nums';
export const FIELD = 'h-9 rounded-sm border border-line bg-surface px-3 font-reading text-sm text-ink focus:border-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt/40';
export const SEARCH = `${FIELD} w-full min-w-0 placeholder:text-muted`;
export const TEXT_BUTTON = 'h-9 cursor-pointer rounded-sm border border-line px-3 font-reading text-sm text-ink transition-colors hover:border-ink-soft disabled:cursor-default disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

export const pct = (value, digits = 1) => (value == null ? '—' : formatPercent(value, digits));

/** "2026-12-18" → "18/12/2026"; "2026-11" → "11/2026". */
export function formatDate(date) {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return day ? `${day}/${month}/${year}` : `${month}/${year}`;
}

export function Sprite({ entry, size = 'h-8 w-8', title }) {
  if (!entry) return <span className={`${size} shrink-0`} aria-hidden="true" />;
  return (
    <img
      src={thumbnailSpriteUrl(entry.id)}
      alt={title ?? ''}
      title={title}
      loading="lazy"
      className={`${size} shrink-0 object-contain [image-rendering:pixelated]`}
    />
  );
}

export function TypeIcons({ types = [] }) {
  const { typeLabel } = useTypeNames();
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      {types.map((type) => (
        <span key={type} title={typeLabel(type)} style={{ color: TYPE_INK[type]?.border }}>
          <TypeIcon type={type} className="h-3.5 w-3.5" />
          <span className="sr-only">{typeLabel(type)}</span>
        </span>
      ))}
    </span>
  );
}

/** Linha pequena de fonte e data, no fim de cada aba ou seção. */
export function SourceLine({ children }) {
  return <p className="font-reading text-xs text-muted">{children}</p>;
}

export function EmptyState({ children }) {
  return <p className="rounded-sm border border-line px-4 py-8 text-center font-reading text-sm text-muted">{children}</p>;
}

/** Abas da página, com o estado ativo no vermelho do tema. */
export function PageTabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`tab-${tab.value}`}
            aria-selected={active}
            aria-controls={`panel-${tab.value}`}
            onClick={() => onChange(tab.value)}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 px-3 py-2 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
              active ? 'border-accent font-semibold text-accent-text' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** Lista com barra fina: nome à esquerda, percentual à direita e a barra de 2px embaixo. */
export function ShareBars({ shares, onSelect, render }) {
  return (
    <ol className="space-y-2">
      {shares.map((share) => {
        const label = render ? render(share) : share.name;
        return (
          <li key={share.key ?? share.name}>
            <div className="flex items-baseline justify-between gap-3 font-reading text-sm">
              {onSelect ? (
                <button type="button" onClick={() => onSelect(share.name)} className="min-w-0 cursor-pointer truncate text-left text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
                  {label}
                </button>
              ) : (
                <span className="min-w-0 truncate text-ink">{label}</span>
              )}
              <span className={`${NUM} shrink-0 text-ink-soft`}>{pct(share.percent)}</span>
            </div>
            <span className="mt-1 block h-0.5 bg-line">
              <span className="block h-full bg-ink-soft" style={{ width: `${Math.min(share.percent, 100)}%` }} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Base | Mega X | Mega Y: a forma cujos dados aparecem. */
export function FormToggle({ options, value, onChange }) {
  if (!options.length) return null;
  return (
    <span role="group" aria-label="Forma" className="inline-flex divide-x divide-line overflow-hidden rounded-sm border border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-8 cursor-pointer px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
            value === option.value ? 'bg-accent/10 font-semibold text-accent-text' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </span>
  );
}
