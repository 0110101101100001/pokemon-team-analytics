import { thumbnailSpriteUrl } from '../../services/api';
import { useChampionsFormats } from '../../hooks/useChampionsFormats';
import { formatPercent } from '../../utils/formatPercent';

// Peças da página Champions e do modo Champions da ficha: bordas de 1px na cor neutra, sem sombra, números na fonte
// do corpo com algarismos tabulares.

export const NUM = 'font-reading tabular-nums';
export const HEADING = 'font-reading text-sm font-semibold text-ink';
export const FIELD = 'h-9 rounded-sm border border-line bg-surface px-3 font-reading text-sm text-ink focus:border-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt/40';
export const SEARCH = `${FIELD} w-full min-w-0 placeholder:text-muted`;
export const TEXT_BUTTON = 'h-9 cursor-pointer rounded-sm border border-line px-3 font-reading text-sm text-ink transition-colors hover:border-ink-soft disabled:cursor-default disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
// Filtro liga/desliga ("Só Megas"): pílula, diferente dos campos, com borda e texto no destaque do tema quando ligado.
export const chipClass = (active) => `h-8 shrink-0 cursor-pointer rounded-full border px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
  active ? 'border-accent font-semibold text-accent-text' : 'border-line text-ink-soft hover:border-ink-soft hover:text-ink'
}`;
// Chip de tipo da Pokédex (PokemonTypeBadge) no tamanho das tabelas.
export const TYPE_CHIP = '!px-1 !py-0.5 !text-xs';

export const pct = (value, digits = 1) => (value == null ? '—' : formatPercent(value, digits));

/** "2026-12-18" → "18/12/2026"; "2026-11" → "11/2026". */
export function formatDate(date) {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return day ? `${day}/${month}/${year}` : `${month}/${year}`;
}

/** Dia local de um instante ISO ("2026-12-19"): a importação das 21h em Brasília já é o dia seguinte em UTC. */
export function localDay(iso) {
  const date = new Date(iso);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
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

/**
 * De onde vieram os pontos de uma build quando não são do próprio formato ("VGC 2026 Reg M-C, 11/2026"): uma
 * regulation nova usa os spreads da anterior até o Smogon publicar o primeiro mês dela. Null quando são do formato.
 */
export function usePointsOrigin(formatId) {
  const { formats } = useChampionsFormats();
  return (build) => {
    if (!build.points || !build.points_format || build.points_format === formatId) return null;
    const label = formats?.find((row) => row.id === build.points_format)?.label ?? build.points_format;
    return `${label}, ${formatDate(build.points_month)}`;
  };
}

/** Os 4 golpes em 2 × 2. */
export function Moves({ moves }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
      {moves.map((move) => <li key={move} className="truncate font-reading text-xs text-ink" title={move}>{move}</li>)}
    </ul>
  );
}

/** Opções do seletor de formato: os atuais, com "(atual)", e os encerrados abaixo, no grupo Anteriores. */
export function FormatOptions({ formats, optionClassName }) {
  const option = (format) => <option key={format.id} value={format.id} className={optionClassName}>{format.optionLabel}</option>;
  const old = formats.filter((format) => !format.active);
  return (
    <>
      {formats.filter((format) => format.active).map(option)}
      {old.length > 0 && <optgroup label="Anteriores">{old.map(option)}</optgroup>}
    </>
  );
}

/** Linha pequena de fonte e data, no fim de cada aba ou seção. */
export function SourceLine({ children }) {
  return <p className="font-reading text-xs text-muted">{children}</p>;
}

/** Aviso de vazio: texto centralizado, sem caixa. `action` ({ label, onClick }): um link embaixo. */
export function EmptyState({ children, action }) {
  return (
    <div className="px-4 py-12 text-center font-reading text-sm text-muted">
      <p className="mx-auto max-w-prose text-pretty">{children}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-3 cursor-pointer text-accent-text underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Abas da página, com o estado ativo no vermelho do tema. A linha de baixo é uma sombra interna, não uma borda: com
 * borda, o traço da aba ativa precisaria sair 1px da caixa, e a rolagem horizontal mostraria uma barra vertical.
 */
export function PageTabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)]">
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
            className={`shrink-0 cursor-pointer border-b-2 px-3 py-2 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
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

/** Botões de escolha única lado a lado (Base | Mega X | Mega Y, Por build | Por Pokémon). */
export function FormToggle({ options, value, onChange, label = 'Forma' }) {
  if (!options.length) return null;
  return (
    <span role="group" aria-label={label} className="inline-flex divide-x divide-line overflow-hidden rounded-sm border border-line">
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
