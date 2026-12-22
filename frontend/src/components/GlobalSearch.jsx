import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Backpack, BookOpen, Disc3, Fingerprint, Medal, Search, X } from 'lucide-react';
import { itemIndexQuery } from '../hooks/sharedQueries';
import { trainersQuery } from '../hooks/trainersQueries';
import { queryClient } from '../services/queryClient';
import { SEARCH_PARAM, SECTIONS, sectionHref, trainerHref } from '../navigation/sections';
import { formatHash, navigateHash } from '../navigation/hashRoute';
import { formatSlug } from '../utils/filters';
import { searchKey } from '../utils/textMatch';
import { moveName } from '../utils/moveNames';
import { itemName } from '../utils/itemNames';
import Modal from './ui/Modal';

const PER_GROUP = 5;
const MIN_LENGTH = 2;

// Grupos na ordem em que aparecem; `path` é a seção que recebe a busca (`#/golpes?busca=...`).
const GROUPS = [
  { key: 'sections', label: 'Seções' },
  { key: 'pokemon', label: 'Pokémon', icon: BookOpen },
  { key: 'moves', label: 'Golpes', icon: Disc3, path: 'golpes' },
  { key: 'abilities', label: 'Habilidades', icon: Fingerprint, path: 'habilidades' },
  { key: 'items', label: 'Itens', icon: Backpack, path: 'itens' },
  { key: 'trainers', label: 'Treinadores', icon: Medal },
];

// Um resultado: `keys` são os textos em que a busca procura (o slug e, quando muda, o nome exibido ou outra ordem).
const result = (id, label, ...alternatives) => ({ id, label, keys: [...new Set([id, label, ...alternatives].map(searchKey))] });

// Megas, Primais e Gigantamax não estão na grade (utils/pokedex), então vêm das listas deles. Acham pelo nome da
// PokéAPI ("charizard-mega-x") e pelo nome falado ("Mega Charizard X", "Charizard Gigantamax").
function megaResult({ name, base }) {
  const primal = name.endsWith('-primal');
  const suffix = name.match(/-mega-([a-z])$/)?.[1]?.toUpperCase() ?? '';
  const label = `${primal ? 'Primal' : 'Mega'} ${formatSlug(base)}${suffix ? ` ${suffix}` : ''}`;
  return result(name, label);
}
const gmaxResult = ({ name, base }) => result(name, `${formatSlug(base)} Gigantamax`, `gigantamax ${base}`, `${base} gmax`);

// Listas que só descem ao abrir a busca: os mesmos índices que as seções de Golpes e Habilidades mostram (um golpe Z
// ou Max da PokéAPI não estaria na tabela de golpes). A que falhar fica de fora até a próxima abertura.
const searchList = (key, query, toResult) => ({ key, query: { ...query, select: (rows) => rows.map(toResult) } });
const dataQuery = (name, load) => ({ queryKey: ['data', name], queryFn: load });
const LISTS = [
  searchList('moves', dataQuery('moves', () => import('../data/moves.json').then((module) => module.default)), ([slug]) => result(slug, moveName(slug))),
  searchList('abilities', dataQuery('abilities', () => import('../data/abilities.json').then((module) => module.default)), ([slug]) => result(slug, formatSlug(slug))),
  searchList('items', itemIndexQuery, ({ name }) => result(name, itemName(name))),
  searchList('trainers', trainersQuery, ({ slug, name }) => result(slug, name)),
  searchList('megas', dataQuery('megas', () => import('../data/megas.json').then((module) => module.default)), megaResult),
  searchList('gmax', dataQuery('gmax', () => import('../data/gmaxForms').then((module) => module.GMAX_FORMS)), gmaxResult),
];
const LIST_QUERIES = LISTS.map(({ query }) => query);
const combineLists = (results) => ({
  lists: Object.fromEntries(LISTS.map(({ key }, index) => [key, results[index].data ?? []])),
  loading: results.some(({ isPending }) => isPending),
});

/** Começa com o termo antes de conter; dentro de cada um, o nome mais curto. */
function rank(list, term) {
  const starts = [];
  const contains = [];
  for (const entry of list) {
    const positions = entry.keys.map((key) => key.indexOf(term)).filter((at) => at >= 0);
    if (positions.length === 0) continue;
    const scored = { entry, length: Math.min(...entry.keys.map((key) => key.length)) };
    if (positions.includes(0)) starts.push(scored);
    else contains.push(scored);
  }
  const byLength = (a, b) => a.length - b.length;
  return [...starts.sort(byLength), ...contains.sort(byLength)].slice(0, PER_GROUP).map(({ entry }) => entry);
}

/**
 * Busca do site inteiro (Ctrl+K): Pokémon, golpes, habilidades, itens, treinadores e seções. O Pokémon abre a ficha;
 * golpe, habilidade e item abrem a seção deles já filtrada; o treinador abre a ficha dele na Liga.
 */
function GlobalSearch({ pool, onSelectPokemon, onClose }) {
  const ids = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const { lists, loading } = useQueries({ queries: LIST_QUERIES, combine: combineLists }, queryClient);
  const [active, setActive] = useState(0);
  const deferred = useDeferredValue(query);

  const pokemon = useMemo(
    () => pool.map((entry) => ({ ...result(entry.name, formatSlug(entry.name)), number: entry.isForm ? null : entry.id })),
    [pool],
  );
  const sections = useMemo(() => SECTIONS.map((section) => ({ ...result(section.path, section.label), icon: section.icon })), []);

  const groups = useMemo(() => {
    const term = searchKey(deferred.trim());
    if (term.length < MIN_LENGTH) return [];
    const byNumber = /^\d+$/.test(term) ? pokemon.filter((entry) => entry.number === Number(term)) : [];
    const sources = { ...lists, sections, pokemon: byNumber.length ? byNumber : [...pokemon, ...lists.megas, ...lists.gmax] };
    return GROUPS.map((group) => ({ ...group, results: rank(sources[group.key], term) }))
      .filter((group) => group.results.length);
  }, [deferred, lists, pokemon, sections]);
  const flat = useMemo(() => groups.flatMap((group) => group.results.map((result) => ({ group, result }))), [groups]);

  useEffect(() => setActive(0), [deferred]);

  const choose = ({ group, result }) => {
    onClose();
    if (group.key === 'pokemon') onSelectPokemon(result.id);
    else if (group.key === 'sections') navigateHash(sectionHref({ path: result.id }));
    else if (group.key === 'trainers') navigateHash(trainerHref(result.id));
    else navigateHash(formatHash([group.path], new URLSearchParams({ [SEARCH_PARAM]: result.id })));
  };

  const onKeyDown = (event) => {
    if (!flat.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current + step + flat.length) % flat.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(flat[Math.min(active, flat.length - 1)]);
    }
  };

  const optionId = (index) => `${ids}-opcao-${index}`;
  const searching = searchKey(deferred.trim()).length >= MIN_LENGTH;
  let index = -1;

  return (
    <Modal
      onClose={onClose}
      initialFocusRef={inputRef}
      labelledBy={`${ids}-titulo`}
      overlayClassName="fixed inset-0 z-[80] flex items-start justify-center bg-scrim/60 p-3 pt-[10vh]"
      className="paper-card flex max-h-[75vh] w-full max-w-xl flex-col shadow-panel"
    >
        <h2 id={`${ids}-titulo`} className="sr-only">Buscar no site</h2>
        <div className="flex items-center gap-2 border-b border-line p-3">
          <Search className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={`${ids}-lista`}
            aria-activedescendant={flat.length ? optionId(Math.min(active, flat.length - 1)) : undefined}
            aria-label="Buscar Pokémon, golpe, habilidade, item, treinador ou seção"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            maxLength={60}
            placeholder="Pokémon, golpe, habilidade, item, treinador..."
            className="min-w-0 flex-1 bg-transparent font-reading text-base text-ink outline-none placeholder:text-ink-soft"
          />
          <button type="button" onClick={onClose} aria-label="Fechar a busca" className="btn-outline !min-h-9 !px-2 !py-1">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div id={`${ids}-lista`} role="listbox" aria-label="Resultados" className="overflow-y-auto p-2">
          {!searching && <p className="px-2 py-6 text-center font-reading text-sm text-ink-soft">Digite ao menos {MIN_LENGTH} letras ou o número do Pokémon.</p>}
          {searching && !flat.length && (
            <p className="px-2 py-6 text-center font-reading text-sm text-ink-soft">{loading ? 'Carregando as listas...' : 'Nada encontrado.'}</p>
          )}
          {groups.map((group) => (
            <div key={group.key} role="group" aria-label={group.label} className="mb-2">
              <p className="px-2 pb-1 pt-2 font-serif text-xs font-bold uppercase tracking-wide text-muted">{group.label}</p>
              {group.results.map((result) => {
                index += 1;
                const at = index;
                const Icon = result.icon ?? group.icon;
                const selected = at === Math.min(active, flat.length - 1);
                return (
                  <div
                    key={result.id}
                    id={optionId(at)}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActive(at)}
                    onClick={() => choose({ group, result })}
                    className={`flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 font-reading text-sm text-ink ${selected ? 'bg-accent/15' : ''}`}
                  >
                    {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />}
                    <span className="min-w-0 flex-1 truncate">{result.label}</span>
                    {result.number && <span className="font-reading text-xs tabular-nums text-ink-soft">#{result.number}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <p className="hidden border-t border-line px-3 py-2 font-reading text-xs text-ink-soft sm:block">
          ↑ ↓ para escolher, Enter para abrir, Esc para fechar. Abra em qualquer tela com Ctrl+K.
        </p>
    </Modal>
  );
}

export default memo(GlobalSearch);
