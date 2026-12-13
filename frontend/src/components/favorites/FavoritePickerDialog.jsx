import { memo, useDeferredValue, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Sparkles, X } from 'lucide-react';
import Sprite from '../Sprite';
import TypeIcon from '../types/TypeIcon';
import { TYPE_NAMES } from '../../data/typeChart';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useTypeNames } from '../../i18n/typeLanguage';
import { itemSpriteUrl, thumbnailSpriteUrl } from '../../services/api';
import { BALLS } from '../../utils/favoritesBoard';
import { createSearchMatcher, formatSlug } from '../../utils/filters';
import { itemName } from '../../utils/itemNames';

// Até aqui os candidatos aparecem todos de uma vez; acima, os primeiros e depois os que a busca encontrar.
const SHOW_ALL_LIMIT = 160;
const SEARCH_LIMIT = 60;

const OPTION = 'flex cursor-pointer flex-col items-center gap-1 rounded-sm border border-transparent p-1 text-center font-reading text-xs leading-tight text-ink hover:border-line-strong hover:bg-ink/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
const SELECTED = '!border-ink bg-accent/15 font-semibold';

function matching(candidates, query) {
  const matches = createSearchMatcher(query);
  if (!matches) return candidates.length <= SHOW_ALL_LIMIT ? candidates : candidates.slice(0, SEARCH_LIMIT);
  return candidates.filter(matches).slice(0, SEARCH_LIMIT);
}

function PokemonOptions({ candidates, value, shiny, empty, onPick }) {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const shown = useMemo(() => matching(candidates, deferred), [candidates, deferred]);

  return (
    <>
      <label className="relative block">
        <span className="sr-only">Buscar Pokémon</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-umber/70" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // O Enter usa o texto do campo, não a lista adiada: digitar e apertar Enter na hora já escolhe.
            const first = event.key === 'Enter' && matching(candidates, query)[0];
            if (first) onPick(first.name);
          }}
          placeholder={`Nome ou número (${candidates.length} Pokémon)`}
          className="paper-field h-11 pl-10"
        />
      </label>
      {shown.length > 0 ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1">
          {shown.map((entry) => (
            <li key={entry.name}>
              <button type="button" onClick={() => onPick(entry.name)} aria-pressed={value === entry.name} className={`${OPTION} w-full ${value === entry.name ? SELECTED : ''}`}>
                <span className="flex h-14 w-14 items-center justify-center">
                  <Sprite src={thumbnailSpriteUrl(entry.id, { shiny: shiny && !entry.isCosplay })} fit={56} crop />
                </span>
                {formatSlug(entry.name)}
              </button>
            </li>
          ))}
        </ul>
      ) : (deferred.trim() || empty) && (
        <p className="py-4 text-center text-sm text-ink-soft">
          {deferred.trim() ? 'Nenhum Pokémon com esse nome aqui.' : empty}
        </p>
      )}
    </>
  );
}

function TypeOptions({ value, onPick }) {
  const { typeLabel } = useTypeNames();
  return (
    <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
      {TYPE_NAMES.map((type) => (
        <li key={type}>
          <button
            type="button"
            data-type={type}
            onClick={() => onPick(type)}
            aria-pressed={value === type}
            className={`type-chip w-full cursor-pointer justify-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt focus-visible:ring-offset-1 ${value === type ? 'ring-2 ring-ink ring-offset-1' : ''}`}
          >
            <TypeIcon type={type} className="h-3.5 w-3.5" />
            {typeLabel(type)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function BallOptions({ value, onPick }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1">
      {BALLS.map((ball) => (
        <li key={ball}>
          <button type="button" onClick={() => onPick(ball)} aria-pressed={value === ball} className={`${OPTION} w-full ${value === ball ? SELECTED : ''}`}>
            <img src={itemSpriteUrl(ball)} alt="" width={30} height={30} loading="lazy" decoding="async" className="h-[60px] w-[60px] [image-rendering:pixelated]" />
            {itemName(ball)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Escolha de um espaço do quadro de favoritos: Pokémon (`candidates`), tipo ou Poké Bola, conforme `kind`.
 * `onPick(valor)` grava; `onPick(null)` esvazia o espaço. Com `onToggleShiny`, o botão Shiny troca o espaço para a
 * versão shiny (`shiny`); `empty` diz por que a lista está vazia.
 */
function FavoritePickerDialog({ title, kind = 'pokemon', candidates = [], value, empty, shiny = false, onToggleShiny, onPick, onClose }) {
  const titleId = useId();
  const closeRef = useRef(null);
  useModalBehavior(onClose, closeRef);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim p-3 animate-fade-in motion-reduce:animate-none md:bg-scrim/80"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="flex max-h-[85vh] w-full max-w-2xl flex-col paper-card shadow-panel">
        <header className="flex items-center gap-3 border-b border-sepia/25 px-5 py-3">
          <h2 id={titleId} className="min-w-0 flex-1 font-serif text-xl font-bold text-ink">{title}</h2>
          {kind === 'pokemon' && onToggleShiny && (
            <button
              type="button"
              onClick={onToggleShiny}
              aria-pressed={shiny}
              className={`btn-outline !min-h-9 !px-3 !py-1 !text-sm ${shiny ? '!border-ink bg-accent/15 font-semibold' : ''}`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Shiny
            </button>
          )}
          {value && (
            <button type="button" onClick={() => onPick(null)} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">Esvaziar</button>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-soft/20 bg-paper text-umber hover:border-ink-soft/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
          {kind === 'type' && <TypeOptions value={value} onPick={onPick} />}
          {kind === 'ball' && <BallOptions value={value} onPick={onPick} />}
          {kind === 'pokemon' && <PokemonOptions candidates={candidates} value={value} shiny={shiny} empty={empty} onPick={onPick} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(FavoritePickerDialog);
