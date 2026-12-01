import { memo } from 'react';
import { TypeStamp } from './PokemonTypeBadge';
import FavoriteButton from './FavoriteButton';
import CompareCardButton from './CompareCardButton';
import DexRegisterButton from './DexRegisterButton';
import { Check } from 'lucide-react';
import { FittedSprite } from './PokemonCard';
import { blobStyle } from '../utils/blob';
import { thumbnailSpriteUrl } from '../services/api';
import { STAT_KEYS, STAT_LABELS, STAT_SHORT } from '../utils/pokedexView';

const MAX_STAT = 255;
export const LIST_ROW_HEIGHT = 56; // a linha (48) + o espaço até a próxima (8)
const LIST_SPRITE_BOX = { w: 46, h: 46 };

/** Total e seis mini-barras (HP a Velocidade). Sem os atributos ainda carregados, um traço no lugar. */
function StatSummary({ stats }) {
  if (!stats) return <span className="w-10 text-right font-mono text-xs text-ink-soft">—</span>;
  const detail = STAT_KEYS.map((key) => `${STAT_LABELS[key]} ${stats[key]}`).join(' · ');
  return (
    <span className="flex items-center gap-2.5" title={detail}>
      <span className="sr-only">{`Total ${stats.total}: ${detail}`}</span>
      <span aria-hidden="true" className="w-10 text-right font-mono text-sm font-bold tabular-nums text-ink">{stats.total}</span>
      <span aria-hidden="true" className="hidden items-end gap-[3px] lg:flex">
        {STAT_KEYS.map((key) => (
          <span key={key} className="flex flex-col items-center gap-0.5">
            <span className="flex h-5 w-2.5 items-end overflow-hidden rounded-sm bg-line/70">
              <span className="block w-full rounded-sm bg-accent" style={{ height: `${Math.max(8, (stats[key] / MAX_STAT) * 100)}%` }} />
            </span>
            <span className="font-mono text-[8px] leading-none text-ink-soft">{STAT_SHORT[key]}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Linha da Pokédex em modo Lista: a linha inteira abre a ficha (botão esticado, como no card) e comparar e
 * favoritar ficam por cima, com áreas de toque de 40 × 40.
 */
function PokemonListRow({
  pokemon, id, number, types = [], index, stats, isSelected, registered = null, desktop = false, selecting = false,
  isFavorite, isCompared, compareFull, onSelect, onToggleFavorite, onToggleCompare, onToggleRegistered,
}) {
  const name = pokemon.replace(/-/g, ' ');
  const sketched = registered === false;
  return (
    <article
      data-selected={isSelected}
      data-sketched={sketched || undefined}
      data-card-index={index}
      className="print-card list-row grid h-16 select-none grid-cols-[2.5rem_3rem_minmax(0,1fr)_auto_auto] items-center gap-x-2 pl-2 pr-0.5 sm:h-12 sm:grid-cols-[3.75rem_2.5rem_minmax(0,1fr)_auto_auto_auto] sm:gap-x-3 lg:h-14 lg:gap-x-4 lg:pl-3"
    >
      <button
        type="button"
        onClick={() => onSelect(pokemon)}
        aria-pressed={isSelected}
        aria-label={`Abrir a ficha de ${name}${sketched ? ' (fora da sua dex)' : ''}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-md focus:outline-none"
      />
      <span className="font-mono text-[11px] font-bold tabular-nums text-ink sm:text-xs">{String(number).padStart(4, '0')}</span>
      {/* A mesma mancha do card, em miniatura, atrás do sprite. */}
      <span className="relative isolate flex h-12 w-12 items-center justify-center sm:h-10 sm:w-10">
        <span aria-hidden="true" className="blob absolute -z-10 h-[86%] aspect-[1.1]" style={blobStyle(id ?? number, types[0])} />
        {desktop ? (
          // No desktop, o sprite recortado e ampliado como no card, numa caixa de 40px (até ~33px de Pokémon).
          <FittedSprite src={thumbnailSpriteUrl(id ?? number)} blob={LIST_SPRITE_BOX} />
        ) : (
          <img
            src={thumbnailSpriteUrl(id ?? number)}
            alt=""
            width={48}
            height={48}
            loading="lazy"
            decoding="async"
            className="card-sprite h-12 w-12 object-contain [image-rendering:pixelated] sm:h-10 sm:w-10"
          />
        )}
      </span>
      <h3 className="truncate font-serif text-base font-bold capitalize text-ink">{name}</h3>
      {/* No celular os tipos ficam empilhados e os atributos saem: a linha tem nº, sprite, nome, tipos e favoritar. */}
      <span className="flex flex-col items-end gap-0.5 sm:flex-row sm:items-center sm:gap-1">
        {types.map((type) => <TypeStamp key={type} type={type} />)}
      </span>
      <span className="max-sm:hidden"><StatSummary stats={stats} /></span>
      <span className="relative z-20 flex items-center">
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
