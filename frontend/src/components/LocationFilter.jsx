import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { MapPin, X } from 'lucide-react';
import { fetchGameLocations } from '../services/gameLocations';
import { LOCATION_FILTER, filterKey, locationFilter } from '../utils/filters';
import { createSearch, createSearchIndex, loadFuzzySearch } from '../utils/search';

const MAX_SUGGESTIONS = 50;
// Os nomes dos locais vêm em inglês da PokéAPI: "rota 1" e "caverna" também acham "Route 1" e "Cave".
const PORTUGUESE_WORDS = [[/\brota\b/gi, 'route'], [/\bcaverna\b/gi, 'cave'], [/\bcidade\b/gi, 'city'], [/\bfloresta\b/gi, 'forest']];
// Só o número ("11") é a rota: a busca da Pokédex leria como número da dex.
const toEnglish = (text) => (/^\d+$/.test(text)
  ? `route ${text}`
  : PORTUGUESE_WORDS.reduce((result, [pattern, word]) => result.replace(pattern, word), text));

/** Os locais do jogo (id de data/games.js); null enquanto carrega, [] sem dados na PokéAPI. */
function useGameLocations(gameId) {
  const [state, setState] = useState({ gameId: null, locations: null });
  useEffect(() => {
    let active = true;
    fetchGameLocations(gameId)
      .then((locations) => active && setState({ gameId, locations }))
      .catch(() => active && setState({ gameId, locations: [] }));
    return () => { active = false; };
  }, [gameId]);
  return state.gameId === gameId ? state.locations : null;
}

/**
 * Filtro "Local" da Pokédex regional: escreve-se o nome e a lista sugere os locais do jogo, com a mesma tolerância a
 * erros da busca da Pokédex ("vicotry road" acha Victory Road). Escolher um local deixa na grade só os Pokémon que
 * aparecem selvagens nele. Um local por vez; o X e a pílula do filtro ativo o tiram.
 */
function LocationFilter({ game, activeFilters, onAddFilter, onRemoveFilter }) {
  const ids = useId();
  const locations = useGameLocations(game.id);
  const current = activeFilters.find((filter) => filter.type === LOCATION_FILTER);
  const currentLocation = locations?.find((location) => location.slug === current?.value.split('|')[1]) ?? null;

  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [fuzzyReady, setFuzzyReady] = useState(false);
  const rootRef = useRef(null);

  // O campo mostra o local escolhido; trocando de local por fora (pílula, outro jogo), ele acompanha.
  useEffect(() => setText(currentLocation?.name ?? ''), [currentLocation]);

  // O índice cria o Fuse na primeira busca depois que o fuse.js chega (utils/search).
  const index = useMemo(() => createSearchIndex((locations ?? []).map((location) => ({ name: location.name }))), [locations]);
  const suggestions = useMemo(() => {
    if (!locations) return [];
    const term = text.trim();
    // Com o local escolhido escrito no campo, a lista mostra todos para trocar.
    if (!term || term === currentLocation?.name) return locations.slice(0, MAX_SUGGESTIONS);
    const rank = createSearch(index, toEnglish(term));
    return locations
      .map((location, order) => ({ location, order, score: rank(location) }))
      .filter(({ score }) => score !== undefined)
      .sort((a, b) => a.score - b.score || a.order - b.order)
      .slice(0, MAX_SUGGESTIONS)
      .map(({ location }) => location);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fuzzyReady refaz a busca com o fuzzy já carregado
  }, [locations, text, index, currentLocation, fuzzyReady]);

  useEffect(() => setActive(0), [text]);

  const empty = locations?.length === 0;
  const pick = (location) => {
    onAddFilter(locationFilter(game.id, location));
    setText(location.name);
    setOpen(false);
  };
  const clear = () => {
    if (current) onRemoveFilter(filterKey(current));
    setText('');
    setOpen(false);
  };

  const onFocus = () => {
    setOpen(true);
    if (!fuzzyReady) loadFuzzySearch().then((ready) => ready && setFuzzyReady(true));
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
      setText(currentLocation?.name ?? '');
      return;
    }
    if (!suggestions.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((at) => (at + step + suggestions.length) % suggestions.length);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      pick(suggestions[Math.min(active, suggestions.length - 1)]);
    }
  };

  const listId = `${ids}-locais`;
  const optionId = (at) => `${ids}-local-${at}`;
  const showList = open && !empty && locations !== null;
  const dismiss = () => {
    setOpen(false);
    setText(currentLocation?.name ?? '');
  };

  return (
    <Popover.Root open={showList} onOpenChange={(next) => !next && dismiss()}>
    <Popover.Anchor asChild>
    <div ref={rootRef} className="relative w-full sm:w-64">
      <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
      <input
        type="text"
        role="combobox"
        aria-label="Filtrar pelos Pokémon de um local do jogo"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && suggestions.length ? optionId(Math.min(active, suggestions.length - 1)) : undefined}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
        }}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        disabled={!locations || empty}
        placeholder={!locations ? 'Carregando os locais...' : empty ? 'Sem locais na PokéAPI' : 'Local (ex.: Route 1)'}
        title={empty ? `A PokéAPI não tem os locais de encontro de ${game.label}.` : undefined}
        autoComplete="off"
        maxLength={40}
        className="h-9 w-full rounded-sm border-[1.5px] border-ink/60 bg-paper pl-8 pr-8 font-reading text-sm font-medium text-ink transition-colors placeholder:text-ink-soft hover:border-ink focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt disabled:cursor-not-allowed disabled:opacity-60"
      />
      {(text || current) && !empty && (
        <button
          type="button"
          onClick={clear}
          aria-label="Tirar o filtro de local"
          className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-ink-soft transition-colors hover:bg-ink/10 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
    </Popover.Anchor>
      <Popover.Portal>
        {/* A lista muda de lado perto da borda da tela; o foco fica no campo (combobox), por isso o Popover não o pega. */}
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => { if (rootRef.current?.contains(event.target)) event.preventDefault(); }}
          className="z-[85] w-[var(--radix-popper-anchor-width)] focus:outline-none"
        >
        <ul
          id={listId}
          role="listbox"
          aria-label="Locais do jogo"
          className="max-h-[min(18rem,var(--radix-popper-available-height))] overflow-y-auto overscroll-contain rounded-sm border-[1.5px] border-ink/60 bg-paper p-1 shadow-panel"
        >
          {suggestions.length === 0 ? (
            <li className="px-2 py-2 font-reading text-sm text-ink-soft">Nenhum local com esse nome.</li>
          ) : suggestions.map((location, at) => {
            const selected = at === Math.min(active, suggestions.length - 1);
            return (
              <li
                key={location.slug}
                id={optionId(at)}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(at)}
                // pointerdown: escolhe antes de o campo perder o foco.
                onPointerDown={(event) => {
                  event.preventDefault();
                  pick(location);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 font-reading text-sm text-ink ${selected ? 'bg-accent/15' : ''}`}
              >
                <span className="min-w-0 truncate">{location.name}</span>
                <span className="shrink-0 font-mono text-xs tabular-nums text-ink-soft" title={`${location.ids.length} Pokémon`}>{location.ids.length}</span>
              </li>
            );
          })}
        </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default memo(LocationFilter);
