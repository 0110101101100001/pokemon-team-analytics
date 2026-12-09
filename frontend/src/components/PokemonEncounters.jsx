import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { fetchPokemonEncounters, itemSpriteUrl } from '../services/api';
import { RARITY_STYLES, groupEncountersByVersion, withHeldItems } from '../utils/encounters';
import { itemName } from '../utils/itemNames';
import BrushLoader from './BrushLoader';

const EncounterLocation = memo(function EncounterLocation({ location }) {
  return (
    <li className="p-2.5 rounded-md bg-page/60 border border-ink/10 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold text-ink leading-snug">{location.name}</span>
        {location.levelRange && (
          <span className="shrink-0 text-xs font-semibold text-umber">{location.levelRange}</span>
        )}
      </div>
      {location.exclusiveTo && (
        <span className="inline-block px-1.5 py-px rounded-md bg-paper border border-ink/15 text-xs font-bold text-umber">
          Só em {location.exclusiveTo.join(', ')}
        </span>
      )}
      <div className="flex flex-wrap gap-1">
        {location.methods.map((method) => (
          <span
            key={method.name}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sketch border text-xs font-semibold ${RARITY_STYLES[method.rarity.tone]}`}
          >
            {method.label}
            <span className="font-medium opacity-80">· {method.rarity.label} {method.chance}%</span>
          </span>
        ))}
      </div>
    </li>
  );
});

// Itens que o Pokémon selvagem segura no jogo, com a chance (Leftovers 100% no Snorlax). Um clique abre o item.
function HeldItems({ items, onOpenItem }) {
  return (
    <div className="space-y-1.5 px-3 pt-3">
      <p className="text-xs font-semibold text-umber">Segurando</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const name = itemName(item.name);
          return (
            <li key={item.name}>
              <button
                type="button"
                onClick={onOpenItem ? () => onOpenItem(item.name) : undefined}
                disabled={!onOpenItem}
                className={`inline-flex items-center gap-1 rounded-sketch border py-0.5 pl-1 pr-2 text-xs font-semibold transition-colors enabled:cursor-pointer enabled:hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${RARITY_STYLES[item.rarity.tone]}`}
              >
                <img src={itemSpriteUrl(item.name)} alt="" width={24} height={24} loading="lazy" decoding="async" className="h-6 w-6 object-contain [image-rendering:pixelated]" />
                {name}
                <span className="font-medium opacity-80">· {item.rarity.label} {item.chance}%</span>
                {item.exclusiveTo && <span className="font-medium opacity-80">· só em {item.exclusiveTo.join(', ')}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const EncounterGroup = memo(function EncounterGroup({ group, open, onToggle, onOpenItem }) {
  const count = group.locations.length;
  const itemCount = group.heldItems.length;
  const panelId = `encounters-${group.key}`;

  return (
    <div data-encounter-group={group.key} className="scroll-mt-28 rounded-md border border-ink/15 bg-paper overflow-hidden">
      <button
        type="button"
        onClick={() => onToggle(group.key)}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-page/60 transition-colors cursor-pointer"
      >
        <span className="text-xs font-bold text-ink">{group.label}</span>
        <span className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-umber">
            {count} {count === 1 ? 'local' : 'locais'}
            {itemCount > 0 && ` · ${itemCount} ${itemCount === 1 ? 'item' : 'itens'}`}
          </span>
          <ChevronDown className={`w-4 h-4 text-umber transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && (
        <div id={panelId} className="border-t border-ink/10">
          {itemCount > 0 && <HeldItems items={group.heldItems} onOpenItem={onOpenItem} />}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3">
            {group.locations.map((location) => (
              <EncounterLocation key={location.id} location={location} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
});

/**
 * `focusKey`: jogo que abre já aberto, com a seção rolada até ele (vindo do "Onde encontrar" de um item).
 * `heldItems`: o `held_items` do /pokemon, os itens que ele segura em cada jogo; `onOpenItem` abre um deles.
 */
function PokemonEncounters({ pokemonId, heldItems = null, onOpenItem = null, focusKey = null }) {
  const [state, setState] = useState({ status: 'loading', groups: [] });
  const [openKey, setOpenKey] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!pokemonId) return;
    let active = true;
    setState({ status: 'loading', groups: [] });
    // Todas as rotas começam fechadas, também ao trocar de Pokémon.
    setOpenKey(null);

    fetchPokemonEncounters(pokemonId)
      .then((data) => {
        if (!active) return;
        setState({ status: 'ready', groups: withHeldItems(groupEncountersByVersion(data), heldItems) });
      })
      .catch(() => { if (active) setState({ status: 'error', groups: [] }); });

    return () => { active = false; };
  }, [pokemonId, heldItems]);

  const toggle = useCallback((key) => setOpenKey((current) => (current === key ? null : key)), []);

  const { status, groups } = state;

  // Com os jogos carregados, abre o pedido e rola até ele (ou até a seção, se o Pokémon não aparece nesse jogo).
  useEffect(() => {
    if (!focusKey || status !== 'ready') return;
    const found = groups.some((group) => group.key === focusKey);
    if (found) setOpenKey(focusKey);
    requestAnimationFrame(() => {
      const target = (found && rootRef.current?.querySelector(`[data-encounter-group="${focusKey}"]`)) || rootRef.current;
      target?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }, [focusKey, status, groups]);

  return (
    <div ref={rootRef} className="paper-card paper-card-quiet scroll-mt-28 space-y-3 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-base font-bold tracking-tight text-ink">Onde encontrar</h3>
        {status === 'ready' && groups.length > 0 && (
          <span className="font-reading text-sm text-ink-soft">
            {groups.length} {groups.length === 1 ? 'jogo' : 'jogos'}
          </span>
        )}
      </div>

      {status === 'loading' && (
        <BrushLoader label="Carregando os locais de encontro..." className="items-start" />
      )}
      {status === 'error' && (
        <p className="text-xs text-umber">Não foi possível carregar os locais de encontro.</p>
      )}
      {status === 'ready' && groups.length === 0 && (
        <p className="text-xs text-umber">Sem registros de encontro selvagem na PokéAPI.</p>
      )}
      {status === 'ready' && groups.length > 0 && (
        <div className="space-y-2">
          {groups.map((group) => (
            <EncounterGroup key={group.key} group={group} open={openKey === group.key} onToggle={toggle} onOpenItem={onOpenItem} />
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(PokemonEncounters);
