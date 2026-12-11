import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleHelp, Dices, Loader2, RotateCcw } from 'lucide-react';
import SectionHeading from '../components/layout/SectionHeading';
import RouletteWheel from '../components/roulette/RouletteWheel';
import PokemonPoolPanel from '../components/roulette/PokemonPoolPanel';
import TypeIcon from '../components/types/TypeIcon';
import { TYPE_ICON_PATHS } from '../components/types/typeIconPaths';
import Sprite from '../components/Sprite';
import { TYPE_NAMES } from '../data/typeChart';
import { gameById } from '../data/games';
import { buildRegionalEntries, useRegionalDex } from '../hooks/useRegionalDex';
import { useTypeNames } from '../i18n/typeLanguage';
import { fetchGameLocations } from '../services/gameLocations';
import { thumbnailSpriteUrl } from '../services/api';
import { ROULETTE_IDLE_MESSAGE, useBirthdayTheme } from '../theme/birthday';
import { formatSlug } from '../utils/filters';
import { filterPool, locationEntries, randomInt, spinRotation, withChosen } from '../utils/roulette';

const MODES = [
  { id: 'pokemon', label: 'Pokémon' },
  { id: 'types', label: 'Tipos' },
];
const HISTORY_SIZE = 12;
// Até aqui a roda escreve os nomes (RouletteWheel) e as fatias ficam na ordem da Pokédex.
const MAX_LABELED = 40;
const TYPE_ORDER = new Map(TYPE_NAMES.map((type, index) => [type, index]));
const INITIAL_FILTERS = { gameId: '', dexSlug: '', location: null, generation: '', type: '', rarity: '', fossil: false, includeForms: false };

const prefersReducedMotion = () =>
  document.documentElement.classList.contains('reduce-motion') || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const typeColors = (type) => ({ color: `var(--type-${type})`, textColor: `var(--type-${type}-text)` });

/** Os ids da PokéAPI do local escolhido ("<jogo>|<local>"): null enquanto carrega, [] se ele não existe mais. */
function useLocationIds(value) {
  const [state, setState] = useState({ value: null, ids: null });
  useEffect(() => {
    if (!value) return undefined;
    let active = true;
    const [gameId, slug] = value.split('|');
    fetchGameLocations(gameId)
      .then((locations) => active && setState({ value, ids: locations.find((location) => location.slug === slug)?.ids ?? [] }))
      .catch(() => active && setState({ value, ids: [] }));
    return () => { active = false; };
  }, [value]);
  return value && state.value === value ? state.ids : null;
}

function ModeSwitch({ mode, onChange, disabled }) {
  return (
    <div role="group" aria-label="O que sortear" className="inline-flex divide-x-[1.5px] divide-line-strong overflow-hidden rounded-sm border-[1.5px] border-line-strong">
      {MODES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={mode === id}
          disabled={disabled}
          onClick={() => onChange(id)}
          className={`h-9 cursor-pointer px-4 font-reading text-sm transition-colors focus:outline-none focus-visible:relative focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt disabled:cursor-not-allowed ${
            mode === id ? 'bg-accent/15 font-semibold text-ink' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function TypePoolPanel({ selected, onChange }) {
  const { typeLabel } = useTypeNames();
  const toggle = (type) => {
    const next = new Set(selected);
    if (next.has(type)) next.delete(type);
    else next.add(type);
    onChange(next);
  };
  return (
    <section aria-labelledby="roleta-tipos" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="roleta-tipos" className="section-title !mb-0">Tipos na roleta</h3>
        <div className="flex gap-2">
          <button type="button" onClick={() => onChange(new Set(TYPE_NAMES))} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">Todos</button>
          <button type="button" onClick={() => onChange(new Set())} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">Nenhum</button>
        </div>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {TYPE_NAMES.map((type) => {
          const on = selected.has(type);
          return (
            <li key={type}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(type)}
                data-type={type}
                className={`type-chip cursor-pointer transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt focus-visible:ring-offset-1 ${on ? '' : 'opacity-35 hover:opacity-60'}`}
              >
                {typeLabel(type)}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Miolo da roda, chapado com contorno de tinta: o ícone do tipo sorteado sobre a cor dele (o nome só se faltar o
 * ícone em TYPE_ICON_PATHS), ou o sprite do Pokémon sorteado. Antes do primeiro giro e durante ele, um ponto de interrogação.
 */
function WheelHub({ item }) {
  const { typeLabel } = useTypeNames();
  const base = 'flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[1.5px] border-ink';
  if (item?.type) {
    return (
      <div
        role="img"
        aria-label={`Tipo sorteado: ${typeLabel(item.type)}`}
        className={`${base} px-1 text-center font-serif text-[clamp(0.7rem,3.2vw,0.875rem)] font-semibold leading-tight`}
        style={{ backgroundColor: `var(--type-${item.type})`, color: `var(--type-${item.type}-text)` }}
      >
        {TYPE_ICON_PATHS[item.type] ? <TypeIcon type={item.type} className="h-[60%] w-[60%]" /> : <span aria-hidden="true">{typeLabel(item.type)}</span>}
      </div>
    );
  }
  if (item?.entry) {
    return (
      <div role="img" aria-label={`Pokémon sorteado: ${item.label}`} className={`${base} bg-surface`}>
        <img src={thumbnailSpriteUrl(item.entry.id)} alt="" className="h-[115%] w-[115%] max-w-none object-contain [image-rendering:pixelated]" />
      </div>
    );
  }
  return (
    <div role="img" aria-label="Nada sorteado ainda" className={`${base} bg-surface`}>
      <CircleHelp className="h-[60%] w-[60%] text-ink-soft" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}

function ResultCard({ item, onSelectPokemon, onShowPokemon }) {
  const { typeLabel } = useTypeNames();
  // No aniversário, o "Let's go gambling!" no lugar do convite para girar.
  const birthday = useBirthdayTheme();
  if (!item) {
    return <p className="font-reading text-sm text-ink-soft">{birthday ? ROULETTE_IDLE_MESSAGE : 'Gire a roleta para sortear.'}</p>;
  }
  if (item.type) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="type-chip !px-3 !py-1.5 !text-lg" data-type={item.type}>{typeLabel(item.type)}</span>
        <button type="button" onClick={() => onShowPokemon(item.type)} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">
          Ver Pokémon desse tipo
        </button>
      </div>
    );
  }
  const { entry } = item;
  return (
    <div className="flex items-center gap-3">
      <Sprite src={thumbnailSpriteUrl(entry.id)} natural={96} scale={1} alt="" className="shrink-0" />
      <div className="min-w-0 space-y-1.5">
        <p className="truncate font-serif text-xl font-bold text-ink">{formatSlug(entry.name)}</p>
        <p className="flex flex-wrap gap-1">
          {entry.types.map((type) => <span key={type} className="type-chip !text-xs" data-type={type}>{typeLabel(type)}</span>)}
        </p>
        <button type="button" onClick={() => onSelectPokemon(entry.name)} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">
          Ver ficha
        </button>
      </div>
    </div>
  );
}

/**
 * Roleta de Pokémon e de tipos. Na de Pokémon, entram os que passam nos filtros (Pokédex nacional ou regional, rota,
 * geração, tipo, raridade, formas) e os escolhidos à mão; na de tipos, os tipos marcados. O sorteio é uniforme
 * (randomInt) e a roda só anima até a fatia já sorteada. "Sem repetir" tira o sorteado na rodada seguinte.
 */
export default function RouletteSection({ pokemonList, onSelectPokemon, onShowPokemon }) {
  const { typeLabel } = useTypeNames();
  const [mode, setMode] = useState('pokemon');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [chosen, setChosen] = useState([]);
  const [onlyChosen, setOnlyChosen] = useState(false);
  const [types, setTypes] = useState(() => new Set(TYPE_NAMES));
  const [noRepeat, setNoRepeat] = useState(false);
  const [removed, setRemoved] = useState(() => new Set());
  const [rotation, setRotation] = useState(0);
  const [spin, setSpin] = useState(null);
  const spinRef = useRef(null);
  spinRef.current = spin;
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const game = filters.gameId ? gameById(filters.gameId) : null;
  const dexSlug = game ? filters.dexSlug || game.dexes[0].slug : null;
  const usesLocation = Boolean(game && filters.location);
  const regional = useRegionalDex(game && !usesLocation ? dexSlug : null);
  const locationIds = useLocationIds(usesLocation ? filters.location.value : null);

  const pokemonPool = useMemo(() => {
    if (onlyChosen) return { status: 'ready', list: chosen };
    let base = pokemonList;
    let keepRegion = null;
    if (usesLocation) {
      if (!locationIds) return { status: 'loading', list: [] };
      base = locationEntries(pokemonList, locationIds, { includeForms: filters.includeForms });
      keepRegion = true;
    } else if (game) {
      if (regional.status === 'error') return { status: 'error', list: chosen };
      if (!regional.numbers) return { status: 'loading', list: [] };
      base = buildRegionalEntries(pokemonList, regional.numbers, game.region);
      keepRegion = game.region;
    }
    return { status: 'ready', list: withChosen(filterPool(base, { ...filters, keepRegion }), chosen) };
  }, [onlyChosen, chosen, pokemonList, usesLocation, locationIds, game, regional, filters]);

  const allItems = useMemo(() => {
    if (mode === 'types') {
      return TYPE_NAMES.filter((type) => types.has(type)).map((type) => ({ key: `t:${type}`, label: typeLabel(type), type, ...typeColors(type) }));
    }
    const pokemon = pokemonPool.list.map((entry) => ({
      key: `p:${entry.id}`,
      label: formatSlug(entry.name),
      sprite: thumbnailSpriteUrl(entry.id),
      entry,
      ...typeColors(entry.types[0] ?? 'normal'),
    }));
    // Com muitas fatias finas lado a lado, as cores viram ruído: juntas pelo tipo principal, a roda mostra arcos de
    // cada tipo. As fatias continuam do mesmo tamanho, então a chance de cada Pokémon não muda.
    if (pokemon.length <= MAX_LABELED) return pokemon;
    return pokemon.sort((a, b) => TYPE_ORDER.get(a.entry.types[0]) - TYPE_ORDER.get(b.entry.types[0]));
  }, [mode, types, typeLabel, pokemonPool.list]);
  const items = useMemo(() => (removed.size ? allItems.filter((item) => !removed.has(item.key)) : allItems), [allItems, removed]);

  const spinning = spin !== null;
  const reducedMotion = spinning ? spin.reducedMotion : false;

  const startSpin = () => {
    let available = items;
    let nextRemoved = removed;
    if (noRepeat && result) {
      nextRemoved = new Set(removed).add(result.key);
      available = allItems.filter((item) => !nextRemoved.has(item.key));
      setRemoved(nextRemoved);
    }
    if (!available.length) return;
    const index = randomInt(available.length);
    const reduced = prefersReducedMotion();
    setResult(null);
    setSpin({ item: available[index], reducedMotion: reduced });
    // Com movimento reduzido, sem voltas: a roda só corre até a fatia sorteada.
    setRotation((current) => spinRotation(current, index, available.length, Math.random(), reduced ? 0 : undefined));
  };

  const finishSpin = useCallback(() => {
    const current = spinRef.current;
    if (!current) return;
    spinRef.current = null;
    setSpin(null);
    setResult(current.item);
    setHistory((list) => [current.item, ...list].slice(0, HISTORY_SIZE));
  }, []);

  const changeMode = (next) => {
    setMode(next);
    setResult(null);
    setRemoved(new Set());
  };
  const choose = useCallback((entry) => setChosen((list) => (list.some((item) => item.id === entry.id) ? list : [...list, entry])), []);
  const unchoose = useCallback((id) => setChosen((list) => list.filter((entry) => entry.id !== id)), []);
  const clearChosen = useCallback(() => setChosen([]), []);

  const loading = mode === 'pokemon' && pokemonPool.status === 'loading';
  const failed = mode === 'pokemon' && pokemonPool.status === 'error';
  const noun = mode === 'types' ? ['tipo', 'tipos'] : ['Pokémon', 'Pokémon'];
  const wheelLabel = `Roleta com ${items.length} ${items.length === 1 ? noun[0] : noun[1]}`;

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeading
        title="Roleta"
        aside={<ModeSwitch mode={mode} onChange={changeMode} disabled={spinning} />}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-8">
        <section aria-label="Roleta" className="paper-card space-y-5 p-4 sm:p-5">
          <RouletteWheel
            items={items}
            rotation={rotation}
            spinning={spinning}
            reducedMotion={reducedMotion}
            onSpinEnd={finishSpin}
            label={wheelLabel}
            hub={<WheelHub item={spinning ? null : result} />}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-reading text-sm text-ink-soft">
              {loading ? (
                <span className="inline-flex items-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Carregando a Pokédex...</span>
              ) : failed ? (
                'Não foi possível carregar esta Pokédex regional agora.'
              ) : (
                <><span className="font-semibold tabular-nums text-ink">{items.length}</span> {items.length === 1 ? noun[0] : noun[1]} na roleta</>
              )}
            </p>
            <button type="button" onClick={startSpin} disabled={spinning || loading || !items.length} className="btn-action">
              <Dices className="h-4 w-4" aria-hidden="true" />
              {spinning ? 'Girando...' : 'Girar'}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
            <label className="flex cursor-pointer items-center gap-2 font-reading text-sm text-ink">
              <input type="checkbox" checked={noRepeat} disabled={spinning} onChange={(event) => setNoRepeat(event.target.checked)} className="h-4 w-4 cursor-pointer accent-olive disabled:cursor-not-allowed" />
              Sem repetir (o sorteado sai da roleta)
            </label>
            {removed.size > 0 && (
              <button type="button" onClick={() => setRemoved(new Set())} disabled={spinning} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Devolver {removed.size}
              </button>
            )}
          </div>
          <div aria-live="polite" className="min-h-24 border-t border-line/60 pt-3">
            <h2 className="section-title">Resultado</h2>
            <ResultCard item={result} onSelectPokemon={onSelectPokemon} onShowPokemon={onShowPokemon} />
          </div>
        </section>

        <div className="min-w-0 space-y-6">
          <section aria-label="O que entra na roleta" className="paper-card p-4 sm:p-5">
            {/* Girando, nada entra nem sai da roleta: o fieldset desliga todos os campos e botões de dentro. */}
            <fieldset disabled={spinning} aria-busy={spinning} className="min-w-0 transition-opacity disabled:opacity-60">
            {mode === 'types' ? (
              <TypePoolPanel selected={types} onChange={setTypes} />
            ) : (
              <PokemonPoolPanel
                filters={filters}
                onChange={setFilters}
                chosen={chosen}
                onChoose={choose}
                onUnchoose={unchoose}
                onClearChosen={clearChosen}
                onlyChosen={onlyChosen}
                onOnlyChosen={setOnlyChosen}
                pokemonList={pokemonList}
              />
            )}
            </fieldset>
          </section>

          {history.length > 0 && (
            <section aria-labelledby="roleta-historico" className="paper-card space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 id="roleta-historico" className="section-title !mb-0">Últimos sorteios</h2>
                <button type="button" onClick={() => setHistory([])} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">Limpar</button>
              </div>
              <ol className="flex flex-wrap gap-1.5">
                {history.map((item, index) => (
                  <li key={`${item.key}-${index}`}>
                    {item.type ? (
                      <span className="type-chip !text-xs" data-type={item.type}>{typeLabel(item.type)}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectPokemon(item.entry.name)}
                        className="flex cursor-pointer items-center gap-1 rounded-sm border border-line-strong bg-paper py-0.5 pl-1 pr-2 font-reading text-sm text-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                      >
                        <img src={thumbnailSpriteUrl(item.entry.id)} alt="" width={28} height={28} loading="lazy" decoding="async" className="h-7 w-7 [image-rendering:pixelated]" />
                        {item.label}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
