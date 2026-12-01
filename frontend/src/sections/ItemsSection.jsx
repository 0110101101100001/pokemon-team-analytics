import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import LoadError from '../components/LoadError';
import BrushLoader from '../components/BrushLoader';
import GameOptions from '../components/GameOptions';
import MoveAbilityModal from '../components/MoveAbilityModal';
import ItemGrid from '../components/items/ItemGrid';
import MachineTable from '../components/items/MachineTable';
import MegaGrid from '../components/items/MegaGrid';
import BerryGrid from '../components/items/BerryGrid';
import BERRIES from '../data/berries.json';
import { BERRY_CATEGORIES, filterBerries } from '../utils/itemData';
import { HeaderSearch, HeaderSegmented, HeaderSelect, OPTION_CLASS } from '../components/layout/HeaderControls';
import HeaderToolbar, { ToolbarRow } from '../components/layout/HeaderToolbar';
import MobileFilters from '../components/layout/MobileFilters';
import ViewToggle from '../components/layout/ViewToggle';
import SectionHeading, { ResultCount } from '../components/layout/SectionHeading';
import { DEFAULT_GAME_ID, GAMES } from '../data/games';
import { ITEM_GROUPS, OTHER_GROUP, categoryOrder, itemGroupOf } from '../data/itemCategories';
import MACHINES from '../data/machines.json';
import { TYPE_NAMES, fetchItemIndex } from '../services/api';
import { formatSlug } from '../utils/filters';
import { createTextMatcher } from '../utils/textMatch';
import { readStored, writeStored } from '../utils/browserStorage';
import { movePowerOf } from '../utils/movePower';
import { MEGAS, filterMegas } from '../utils/megas';
import { resolveTrainerPokemon } from '../utils/trainers';

const VIEWS = [
  { value: 'items', label: 'Itens' },
  { value: 'machines', label: 'TMs' },
  { value: 'megas', label: 'Megas' },
  { value: 'berries', label: 'Berries' },
];

// Palavra da contagem no subtítulo, por visão (as TMs também são itens).
const COUNT_WORDS = {
  items: { singular: 'item', plural: 'itens' },
  machines: { singular: 'item', plural: 'itens' },
  megas: { singular: 'Mega', plural: 'Megas e Primais' },
  berries: { singular: 'Berry', plural: 'Berries' },
};

const SEARCH_LABELS = {
  items: ['Pesquisar item por nome', 'Nome do item...'],
  machines: ['Pesquisar item por golpe ou número', 'Golpe ou número (ex.: tm26)...'],
  megas: ['Pesquisar Mega por Pokémon ou pedra', 'Pokémon ou pedra (ex.: charizardite)...'],
  berries: ['Pesquisar Berry por nome', 'Nome da Berry (ex.: sitrus)...'],
};

// Dica de cada visão: carimbo à direita do título (sm+) ou "i" no celular.
const ITEM_HINTS = {
  items: 'Toque num item para ver o efeito',
  machines: 'Toque num golpe para ver os detalhes',
  megas: 'Toque na pedra ou na habilidade para ver o efeito',
  berries: 'Toque numa Berry para ver o efeito em batalha',
};

// As máquinas têm a sua própria visão; fora dela, o bolso "machines" só repetiria a lista.
const MACHINE_POCKET = 'machines';

// Cada item ganha o grupo do filtro; a lista sai na ordem dos grupos (itens segurados primeiro), depois por categoria.
function toListing(items) {
  return items
    .filter((item) => item.pocket !== MACHINE_POCKET)
    .map((item) => {
      const { group, order } = itemGroupOf(item.category);
      return { ...item, group: group.id, order, categoryOrder: categoryOrder(item.category) };
    })
    .sort((a, b) => a.order - b.order || a.categoryOrder - b.categoryOrder || a.id - b.id);
}

// Brilliant Diamond / Shining Pearl fica de fora: a PokéAPI só tem 17 das 100 máquinas do jogo.
const MACHINE_GAMES = GAMES.filter((game) => MACHINES.games[game.id] && game.id !== 'brilliant-diamond-shining-pearl');

const machinesOf = (gameId) =>
  MACHINES.games[gameId].map(([code, move]) => {
    const [type, damageClass, power, accuracy] = MACHINES.moves[move];
    return { code, move, type, damageClass, power: movePowerOf({ name: move, power }), accuracy };
  });

// Grade ou Lista dos itens, guardada no navegador para voltar igual na próxima visita.
const ITEM_LAYOUT_KEY = 'smearglepedia-items-view';

function useItemLayout() {
  const [layout, setLayout] = useState(() => (readStored(ITEM_LAYOUT_KEY) === 'list' ? 'list' : 'grid'));
  useEffect(() => writeStored(ITEM_LAYOUT_KEY, layout), [layout]);
  return [layout, setLayout];
}


// Índice dos itens, baixado na primeira vez que a visão Itens abre; `retry` volta para 'idle' e busca de novo.
function useItemIndex(enabled) {
  const [state, setState] = useState({ status: 'idle', items: [] });

  useEffect(() => {
    if (!enabled || state.status !== 'idle') return;
    setState({ status: 'loading', items: [] });
    fetchItemIndex()
      .then((items) => setState({ status: 'ready', items: toListing(items) }))
      .catch(() => setState({ status: 'error', items: [] }));
  }, [enabled, state.status]);

  const retry = useCallback(() => setState({ status: 'idle', items: [] }), []);
  return { ...state, retry };
}

export default function ItemsSection({ entryByName, onSelectPokemon }) {
  const [view, setView] = useState('items');
  const [itemLayout, setItemLayout] = useItemLayout();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [category, setCategory] = useState('');
  const [gameId, setGameId] = useState(DEFAULT_GAME_ID);
  const [moveType, setMoveType] = useState('');
  // Código da máquina com a lista de quem aprende aberta (ex.: "tm26").
  const [openMachine, setOpenMachine] = useState(null);
  // { kind: 'item' | 'move', name }
  const [detail, setDetail] = useState(null);

  const deferredQuery = useDeferredValue(query);
  const showingItems = view === 'items';
  const showingMegas = view === 'megas';
  const showingBerries = view === 'berries';
  const [berryCategory, setBerryCategory] = useState('');
  const index = useItemIndex(showingItems);

  // Só os grupos que têm itens; "Outros" aparece apenas se a PokéAPI trouxer uma categoria fora dos grupos.
  const groups = useMemo(() => {
    const present = new Set(index.items.map((item) => item.group));
    return [...ITEM_GROUPS, OTHER_GROUP].filter(({ id }) => present.has(id));
  }, [index.items]);

  // A lista já vem ordenada por grupo e categoria: o Set guarda essa ordem.
  const categories = useMemo(() => {
    const scoped = group ? index.items.filter((item) => item.group === group) : index.items;
    return [...new Set(scoped.map((item) => item.category))];
  }, [index.items, group]);

  const items = useMemo(() => {
    const matches = createTextMatcher(deferredQuery);
    return index.items.filter((item) =>
      (!group || item.group === group) &&
      (!category || item.category === category) &&
      matches(item.name));
  }, [index.items, group, category, deferredQuery]);

  const gameMachines = useMemo(() => machinesOf(gameId), [gameId]);
  const machines = useMemo(() => {
    const matches = createTextMatcher(deferredQuery);
    return gameMachines.filter((machine) => (!moveType || machine.type === moveType) && matches(machine.move, machine.code));
  }, [gameMachines, moveType, deferredQuery]);

  const berries = useMemo(
    () => filterBerries(BERRIES, { term: deferredQuery, category: berryCategory, type: moveType }),
    [deferredQuery, berryCategory, moveType],
  );
  const megas = useMemo(() => filterMegas(MEGAS, { term: deferredQuery, type: moveType }), [deferredQuery, moveType]);
  // A forma base pela entrada da Pokédex ("pyroar-male" → "pyroar"); sem ela, o nome fica sem atalho.
  const resolveBase = useCallback(
    (name) => resolveTrainerPokemon(entryByName, name) ?? entryByName.get(name.split('-')[0]) ?? null,
    [entryByName],
  );

  const handleQuery = useCallback((e) => setQuery(e.target.value), []);
  const handleGroup = useCallback((e) => {
    setGroup(e.target.value);
    setCategory('');
  }, []);
  const selectItem = useCallback((name) => setDetail({ kind: 'item', name }), []);
  const selectMove = useCallback((name) => setDetail({ kind: 'move', name }), []);
  const selectAbility = useCallback((name) => setDetail({ kind: 'ability', name }), []);
  const closeDetail = useCallback(() => setDetail(null), []);
  const toggleMachine = useCallback((code) => setOpenMachine((current) => (current === code ? null : code)), []);
  const handleGame = useCallback((e) => {
    setGameId(e.target.value);
    setOpenMachine(null);
  }, []);
  const gameLabel = MACHINE_GAMES.find((game) => game.id === gameId)?.label ?? formatSlug(gameId);

  const countByView = { items: items.length, machines: machines.length, megas: megas.length, berries: berries.length };
  const count = countByView[view];
  const [searchLabel, searchPlaceholder] = SEARCH_LABELS[view];
  // Filtros de cada visão (o jogo das TMs é a escolha da tabela, não um filtro).
  const filterCount = showingItems
    ? (group ? 1 : 0) + (category ? 1 : 0)
    : showingBerries ? (berryCategory ? 1 : 0) + (moveType ? 1 : 0) : moveType ? 1 : 0;
  const clearFilters = () => {
    if (showingItems) {
      handleGroup({ target: { value: '' } });
    } else {
      setBerryCategory('');
      setMoveType('');
    }
  };

  // Os mesmos controles na barra (sm+) e no sheet de filtros do celular.
  const filterControls = (
    <>
          {showingItems ? (
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-1.5 max-sm:grid-cols-1 sm:gap-2 lg:contents">
              <HeaderSelect label="Filtrar por grupo de itens" value={group} onChange={handleGroup} className="lg:w-44 lg:shrink-0">
                <option value="" className={OPTION_CLASS}>Todos os grupos</option>
                {groups.map(({ id, label }) => (
                  <option key={id} value={id} className={OPTION_CLASS}>{label}</option>
                ))}
              </HeaderSelect>
              {/* As categorias só fazem sentido dentro de um grupo: sem grupo escolhido, o campo fica desativado. */}
              <HeaderSelect
                label={group ? 'Filtrar por categoria' : 'Filtrar por categoria (escolha um grupo primeiro)'}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={!group}
                className="lg:w-44 lg:shrink-0"
              >
                <option value="" className={OPTION_CLASS}>{group ? 'Todas as categorias' : 'Escolha um grupo'}</option>
                {categories.map((name) => <option key={name} value={name} className={OPTION_CLASS}>{formatSlug(name)}</option>)}
              </HeaderSelect>
              <ViewToggle value={itemLayout} onChange={setItemLayout} className="w-[5.5rem] sm:w-auto" />
            </div>
          ) : showingBerries ? (
            <div className="grid grid-cols-2 gap-1.5 max-sm:grid-cols-1 sm:gap-2 lg:contents">
              <HeaderSelect label="Filtrar Berries pela função" value={berryCategory} onChange={(e) => setBerryCategory(e.target.value)} className="lg:w-48 lg:shrink-0">
                <option value="" className={OPTION_CLASS}>Todas as funções</option>
                {Object.entries(BERRY_CATEGORIES).map(([value, label]) => <option key={value} value={value} className={OPTION_CLASS}>{label}</option>)}
              </HeaderSelect>
              <HeaderSelect label="Filtrar Berries pelo tipo do Natural Gift" value={moveType} onChange={(e) => setMoveType(e.target.value)} className="lg:w-44 lg:shrink-0">
                <option value="" className={OPTION_CLASS}>Natural Gift: todos</option>
                {TYPE_NAMES.map((type) => <option key={type} value={type} data-type={type} className={OPTION_CLASS}>{formatSlug(type)}</option>)}
              </HeaderSelect>
            </div>
          ) : showingMegas ? (
            <HeaderSelect label="Filtrar Megas por tipo" value={moveType} onChange={(e) => setMoveType(e.target.value)} className="lg:w-44 lg:shrink-0">
              <option value="" className={OPTION_CLASS}>Todos os tipos</option>
              {TYPE_NAMES.map((type) => <option key={type} value={type} data-type={type} className={OPTION_CLASS}>{formatSlug(type)}</option>)}
            </HeaderSelect>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 max-sm:grid-cols-1 sm:gap-2 lg:contents">
              <HeaderSelect label="Jogo dos itens" value={gameId} onChange={handleGame} className="lg:w-44 lg:shrink-0">
                <GameOptions games={MACHINE_GAMES} />
              </HeaderSelect>
              <HeaderSelect label="Filtrar por tipo do golpe" value={moveType} onChange={(e) => setMoveType(e.target.value)}>
                <option value="" className={OPTION_CLASS}>Todos os tipos</option>
                {TYPE_NAMES.map((type) => <option key={type} value={type} data-type={type} className={OPTION_CLASS}>{formatSlug(type)}</option>)}
              </HeaderSelect>
            </div>
          )}
    </>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <HeaderToolbar>
        <ToolbarRow rowFrom="lg">
          {/* Celular: as visões numa linha e a busca com o botão de filtros na de baixo. */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2 lg:contents">
            <HeaderSegmented label="Visão dos itens" options={VIEWS} value={view} onChange={setView} className="shrink-0" />
            <div className="flex min-w-0 flex-1 gap-1.5 lg:contents">
              <HeaderSearch
                label={searchLabel}
                placeholder={searchPlaceholder}
                value={query}
                onChange={handleQuery}
                className="min-w-0 lg:flex-1"
              />
              <MobileFilters count={filterCount} onClear={view === 'machines' ? () => setMoveType('') : clearFilters}>{filterControls}</MobileFilters>
            </div>
          </div>
          <div className="max-sm:hidden lg:contents">{filterControls}</div>
        </ToolbarRow>
      </HeaderToolbar>

      <SectionHeading
        title="Inventário e Mochila"
        subtitle={<ResultCount count={count} {...COUNT_WORDS[view]} query={deferredQuery} />}
        hint={ITEM_HINTS[view]}
      />

      {showingBerries ? (
        <BerryGrid berries={berries} onSelect={selectItem} onClearFilters={clearFilters} />
      ) : showingMegas ? (
        <MegaGrid
          megas={megas}
          resolveBase={resolveBase}
          onSelectPokemon={onSelectPokemon}
          onSelectItem={selectItem}
          onSelectAbility={selectAbility}
          onClearFilters={clearFilters}
        />
      ) : !showingItems ? (
        <MachineTable
          machines={machines}
          gameId={gameId}
          gameLabel={gameLabel}
          openCode={openMachine}
          onToggle={toggleMachine}
          onSelectMove={selectMove}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
          onClearFilters={() => setMoveType('')}
        />
      ) : index.status === 'ready' ? (
        <ItemGrid items={items} onSelect={selectItem} view={itemLayout} onClearFilters={clearFilters} />
      ) : index.status === 'error' ? (
        <LoadError onRetry={index.retry} />
      ) : (
        <BrushLoader label="Revirando a mochila..." className="py-16" />
      )}

      {detail && <MoveAbilityModal kind={detail.kind} name={detail.name} onClose={closeDetail} />}
    </div>
  );
}
