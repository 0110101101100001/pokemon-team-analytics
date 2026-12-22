import { memo } from 'react';
import { TypeStamp } from './PokemonTypeBadge';
import FavoriteButton from './FavoriteButton';
import CompareCardButton from './CompareCardButton';
import DexRegisterButton from './DexRegisterButton';
import { Check } from 'lucide-react';
import { FittedSprite } from './PokemonCard';
import { blobStyle } from '../utils/blob';
import { useGridSprite } from '../hooks/useGridSprite';
import { STAT_KEYS, STAT_LABELS, STAT_SHORT } from '../utils/pokedexView';
import { CheckeredFlagIcon } from './BirthdayIcons';
import { RACE_NUMBER_ID } from '../theme/birthday';
import { useCardReferences } from '../hooks/useCardReferences';

// As barras vão até 150 (quase todo atributo base fica abaixo disso); acima, a barra enche e ganha uma ponta escura.
const STAT_SCALE = 150;
export const LIST_ROW_HEIGHT = 72; // a linha (64) + o espaço até a próxima (8)
const LIST_SPRITE_BOX = { w: 46, h: 46 };
// A cor de cada atributo (tokens --stat-*, themes.css), a mesma das barras da ficha.
const STAT_COLORS = {
  hp: 'var(--stat-hp)', atk: 'var(--stat-attack)', def: 'var(--stat-defense)',
  spa: 'var(--stat-special-attack)', spd: 'var(--stat-special-defense)', spe: 'var(--stat-speed)',
};

/**
 * Colunas da lista, iguais na linha e no cabeçalho: Nº, sprite, nome, tipos, total, barras (lg+) e ações.
 * No celular os tipos ficam empilhados e o total e as barras saem.
 */
export const LIST_COLUMNS =
  'grid-cols-[2.5rem_3.5rem_minmax(0,1fr)_auto_auto] sm:grid-cols-[3.75rem_3.5rem_minmax(0,1fr)_11rem_3rem_7rem] lg:grid-cols-[3.75rem_3.5rem_minmax(0,1fr)_11rem_3rem_13rem_7rem]';
const LIST_GAP = 'gap-x-2 sm:gap-x-3 lg:gap-x-4';

/** Total e seis barras (HP a Velocidade) de 32px. Sem os atributos ainda carregados, um traço no lugar. */
function StatSummary({ stats }) {
  if (!stats) {
    return (
      <>
        <span className="text-right font-reading text-sm text-ink-soft max-sm:hidden">—</span>
        <span className="max-lg:hidden" />
      </>
    );
  }
  const detail = STAT_KEYS.map((key) => `${STAT_LABELS[key]} ${stats[key]}`).join(' · ');
  return (
    <>
      <span className="text-right font-reading text-sm font-bold tabular-nums text-ink max-sm:hidden" title={detail}>
        <span className="sr-only">{`Total ${stats.total}: ${detail}`}</span>
        <span aria-hidden="true">{stats.total}</span>
      </span>
      <span aria-hidden="true" className="grid grid-cols-6 gap-1 max-lg:hidden" title={detail}>
        {STAT_KEYS.map((key) => (
          <span key={key} className="flex flex-col items-center gap-0.5">
            <span className="relative flex h-8 w-full items-end overflow-hidden rounded-sm bg-line/60">
              <span
                className="block w-full rounded-sm"
                style={{ height: `${Math.max(6, Math.min(1, stats[key] / STAT_SCALE) * 100)}%`, backgroundColor: STAT_COLORS[key] }}
              />
              {stats[key] > STAT_SCALE && <span className="absolute inset-x-0 top-0 h-1 bg-ink/70" />}
            </span>
            <span className="font-reading text-xs leading-none text-ink-soft">{STAT_SHORT[key]}</span>
          </span>
        ))}
      </span>
    </>
  );
}

// Cabeçalho da lista: cada coluna ordenável é um botão ligado ao mesmo estado do select "Ordenar".
const HEADER_SORTS = [
  { label: 'Nº', sorts: ['number', 'number-desc'], className: '' },
  { label: 'Nome', sorts: ['name', 'name-desc'], className: 'col-start-3' },
  { label: 'Tipo', sorts: ['type'], className: '' },
  // Coluna alinhada à direita: a seta vai antes do nome, para "Total" ficar em cima dos números.
  { label: 'Total', sorts: ['total', 'total-asc'], className: 'flex-row-reverse justify-self-end' },
];
const ARROWS = { number: '↑', 'number-desc': '↓', name: '↑', 'name-desc': '↓', type: '↑', total: '↓', 'total-asc': '↑' };

export function PokemonListHeader({ sort, onSortChange, className = '', style }) {
  return (
    <div role="group" aria-label="Ordenar a lista" className={`grid items-center ${LIST_COLUMNS} ${LIST_GAP} border-b-[1.5px] border-ink bg-bg pb-1.5 pl-2 pr-0.5 pt-2 max-sm:hidden lg:pl-3 ${className}`} style={style}>
      {HEADER_SORTS.map(({ label, sorts, className: column }) => {
        const active = sorts.includes(sort);
        // Nº, Nome e Total alternam entre as duas direções a cada clique; Tipo só liga a própria ordem.
        const next = active && sorts.length > 1 ? sorts[(sorts.indexOf(sort) + 1) % sorts.length] : sorts[0];
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSortChange(next)}
            aria-pressed={active}
            aria-label={`Ordenar por ${label}${active ? ` (${ARROWS[sort] === '↓' ? 'decrescente' : 'crescente'})` : ''}`}
            className={`flex h-8 cursor-pointer items-center gap-1 rounded-sm font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
              active ? 'font-bold text-ink' : 'text-ink-soft hover:text-ink'
            } ${column}`}
          >
            {label}
            <span aria-hidden="true" className={`font-reading text-xs ${active ? '' : 'opacity-0'}`}>{active ? ARROWS[sort] : '↑'}</span>
          </button>
        );
      })}
      <span className="flex h-8 items-center font-reading text-sm text-ink-soft max-lg:hidden">Atributos base</span>
    </div>
  );
}

/**
 * Linha da Pokédex em modo Lista: a linha inteira abre a ficha (botão esticado, como no card) e comparar e
 * favoritar ficam por cima, com áreas de toque de 40 × 40.
 */
function PokemonListRow({
  pokemon, id, number, types = [], index, stats, isSelected, registered = null, selecting = false,
  isFavorite, isCompared, compareFull, onSelect, onToggleFavorite, onToggleCompare, onToggleRegistered, pole = false,
}) {
  const gridSprite = useGridSprite();
  const name = pokemon.replace(/-/g, ' ');
  const sketched = registered === false;
  // Aniversário: o 16 do Pidgey e a bandeira da pole, desligáveis na Aparência.
  const refs = useCardReferences();
  return (
    <article
      data-selected={isSelected}
      data-sketched={sketched || undefined}
      data-card-index={index}
      data-no-deco
      data-race-number={(refs && id === RACE_NUMBER_ID) || undefined}
      className={`print-card list-row grid h-16 select-none items-center pl-2 pr-0.5 lg:pl-3 ${LIST_COLUMNS} ${LIST_GAP}`}
    >
      <button
        type="button"
        onClick={() => onSelect(pokemon)}
        aria-pressed={isSelected}
        aria-label={`Abrir a ficha de ${name}${sketched ? ' (fora da sua dex)' : ''}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-md focus:outline-none"
      />
      <span className="race-number-host relative font-reading text-xs font-semibold tabular-nums text-ink-soft">
        {String(number).padStart(4, '0')}
        {refs && pole && <CheckeredFlagIcon className="pole-flag" />}
      </span>
      {/* A mesma mancha do card, em miniatura, atrás do sprite. */}
      <span className="illusion-sprite relative isolate flex h-14 w-14 items-center justify-center">
        <span aria-hidden="true" className="blob absolute -z-10 h-[86%] aspect-[1.1]" style={blobStyle(id ?? number, types[0])} />
        {/* O sprite recortado em 1× (ou ½ se não couber em 56px): na pixel art, pixels sempre quadrados. */}
        <FittedSprite {...gridSprite(id ?? number)} blob={LIST_SPRITE_BOX} />
      </span>
      <h3 className="truncate font-serif text-base font-bold capitalize text-ink">{name}</h3>
      {/* No celular os tipos ficam empilhados e os atributos saem: a linha tem nº, sprite, nome, tipos e favoritar. */}
      <span className="flex flex-col items-end gap-0.5 sm:flex-row sm:items-center sm:justify-start sm:gap-1">
        {types.map((type) => <TypeStamp key={type} type={type} />)}
      </span>
      <StatSummary stats={stats} />
      <span className="relative z-20 flex items-center justify-end">
        {onToggleRegistered && registered !== null && (
          <DexRegisterButton name={pokemon} label={name} active={registered} onToggle={onToggleRegistered} />
        )}
        {/* Comparar: no hover e no foco (.card-compare); no toque, só no modo de seleção, como caixa de 44px. */}
        {onToggleCompare && !selecting && (
          <CompareCardButton className="card-compare max-sm:hidden" name={pokemon} label={name} active={isCompared} full={compareFull} onToggle={onToggleCompare} />
        )}
        {onToggleCompare && selecting && (
          <button
            type="button"
            role="checkbox"
            aria-checked={isCompared}
            aria-label={`Comparar ${name}`}
            disabled={compareFull && !isCompared}
            onClick={() => onToggleCompare(pokemon)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--focus)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className={`flex h-6 w-6 items-center justify-center rounded-sm border-2 border-ink ${isCompared ? 'bg-accent-fill text-accent-on' : 'bg-surface'}`}>
              {isCompared && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
            </span>
          </button>
        )}
        {onToggleFavorite && (
          <FavoriteButton className="max-sm:h-11 max-sm:w-11" name={pokemon} label={name} active={isFavorite} onToggle={onToggleFavorite} />
        )}
      </span>
    </article>
  );
}

export default memo(PokemonListRow);
