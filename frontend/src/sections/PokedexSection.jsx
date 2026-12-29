import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import CollectionTabs, { ClearHistoryLink, CollectionNotice } from '../components/CollectionTabs';
import { UnderlineTabs } from '../components/ui/Tabs';
import FiltersBar, { ActiveFilters, AdvancedFilters } from '../components/FiltersBar';
import PokemonGrid from '../components/PokemonGrid';
import HeaderToolbar, { ToolbarRow } from '../components/layout/HeaderToolbar';
import SectionHeading, { ResultCount } from '../components/layout/SectionHeading';
import { useHeaderCollapsed } from '../components/layout/headerContext';
import { buildRegionalEntries, useRegionalDex } from '../hooks/useRegionalDex';
import { useFormsByGeneration } from '../hooks/useFormsByGeneration';
import LocationFilter from '../components/LocationFilter';
import { regionalFormsByGeneration } from '../utils/pokedex';
import { useBaseStats, viewNeedsStats } from '../hooks/usePokedexView';
import { sortEntries } from '../utils/pokedexView';
import { useTypeLanguage, useTypeNames } from '../i18n/typeLanguage';
import { MAX_TYPE_FILTERS, createFilter, typeFilterCount } from '../utils/filters';
import { setRegistered, usePreferences } from '../preferences/usePreferences';
import { resolveFormEntry } from '../utils/formEntry';
import BrushLoader from '../components/BrushLoader';
import { useChampionsFormats } from '../hooks/useChampionsFormats';
import { useChampionsRoster } from '../hooks/useChampionsRoster';
import { useActiveTheme } from '../theme/activeTheme';
import { useThemeCopy } from '../theme/themeCopy';
import { monthTypeFor } from '../theme/monthType';

const MegaGrid = lazy(() => import('../components/MegaGrid'));
const GmaxGrid = lazy(() => import('../components/GmaxGrid'));

// megas.json só é baixado quando a aba Megas abre.
function useMegaModule(enabled) {
  const [module, setModule] = useState(null);
  useEffect(() => {
    if (!enabled || module) return;
    let alive = true;
    import('../utils/megas').then((loaded) => alive && setModule(loaded));
    return () => { alive = false; };
  }, [enabled, module]);
  return module;
}

// A lista Gigantamax só é carregada quando a aba abre.
function useGmaxModule(enabled) {
  const [module, setModule] = useState(null);
  useEffect(() => {
    if (!enabled || module) return;
    let alive = true;
    import('../data/gmaxForms').then((loaded) => alive && setModule(loaded));
    return () => { alive = false; };
  }, [enabled, module]);
  return module;
}

/** { index, top } do primeiro card (ou linha) da Pokédex visível abaixo do header, ou null no topo da página. */
function firstVisibleCard() {
  if (window.scrollY <= 0) return null;
  const headerBottom = document.querySelector('header.app-header')?.getBoundingClientRect().bottom ?? 0;
  const card = [...document.querySelectorAll('[data-card-index]')]
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => rect.bottom > headerBottom + 8)
    .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)[0];
  return card ? { index: Number(card.node.dataset.cardIndex), top: card.rect.top } : null;
}

const REGIONAL_NOTICES = {
  loading: { icon: Loader2, iconClass: 'animate-spin', text: 'Carregando a Pokédex regional...' },
  error: { icon: TriangleAlert, iconClass: 'text-danger', text: 'Não foi possível carregar esta Pokédex regional agora. Tente de novo em instantes.' },
};
const CHAMPIONS_NOTICES = {
  loading: { icon: Loader2, iconClass: 'animate-spin', text: 'Carregando o roster do Champions...' },
  error: { icon: TriangleAlert, iconClass: 'text-danger', text: 'Não foi possível carregar o roster do Champions agora. Tente de novo em instantes.' },
  empty: { icon: TriangleAlert, iconClass: 'text-muted', text: 'O roster do Pokémon Champions ainda não foi importado.' },
};

function RegionalNotice({ status, notices = REGIONAL_NOTICES }) {
  const { icon: Icon, iconClass, text } = notices[status];
  return (
    <p className="flex items-center justify-center gap-2 py-16 text-center text-sm font-medium text-muted">
      <Icon className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
      {text}
    </p>
  );
}

/** Seletor das dexes de um jogo que tem mais de uma (Kalos em três partes, DLCs de Galar e Paldea). */
function DexAreaTabs({ dexes, value, onChange }) {
  const items = dexes.map((dex) => ({ value: dex.slug, label: dex.label }));
  return <UnderlineTabs items={items} value={value} onChange={onChange} label="Área da Pokédex regional" />;
}

function PokedexSection({
  pokedex,
  pokemonList,
  entryByName,
  eggGroupNames,
  collections,
  selectedName,
  pokedexView,
  onSelect,
  onToggleFavorite,
  comparedSet,
  onToggleCompare,
  onLogin,
}) {
  const collapsed = useHeaderCollapsed();
  const { scope, game, dex, collection, searchTerm, applyFilters, suggestFor } = pokedex;
  // A barra de busca guarda o texto digitado; limpar pelo estado vazio a remonta já sem ele.
  const [searchBarKey, setSearchBarKey] = useState(0);
  const { clearFilters, setSearchTerm } = pokedex;
  const clearSearch = useCallback(() => {
    clearFilters();
    setSearchTerm('');
    setSearchBarKey((key) => key + 1);
  }, [clearFilters, setSearchTerm]);
  const { setCollection } = pokedex;
  const showAll = useCallback(() => setCollection('all'), [setCollection]);
  // Megas e Primais e Gigantamax ficam nos filtros avançados: cada botão troca a grade pelas fichas e volta para Todos.
  const specialView = collection === 'megas' || collection === 'gmax' ? collection : null;
  const toggleSpecial = useCallback((value) => setCollection(collection === value ? 'all' : value), [collection, setCollection]);
  const isRegional = scope === 'regional';
  const regional = useRegionalDex(isRegional ? dex.slug : null);
  // Recorte Champions: o roster legal do formato escolhido (o primeiro da lista, o VGC ativo, por padrão).
  const isChampions = scope === 'champions';
  const { formats: championsFormats } = useChampionsFormats(isChampions);
  const championsFormat = championsFormats?.find((format) => format.id === pokedex.championsFormatId) ?? championsFormats?.[0] ?? null;
  const roster = useChampionsRoster(isChampions ? championsFormat?.id ?? null : null, pokemonList);
  const championsStatus = championsFormats === null ? 'loading' : !championsFormat ? 'empty' : roster.status;

  const preferences = usePreferences();
  // Preferência da conta: sem formas, a grade (e as coleções sobre ela) fica só com as espécies.
  const showForms = preferences.values.show_forms;
  // Preferência do navegador: na Nacional, as formas regionais na geração da região (Rattata de Alola em Alola).
  const formsByGeneration = useFormsByGeneration();
  const scopedList = useMemo(() => {
    if (isRegional) {
      const list = regional.numbers ? buildRegionalEntries(pokemonList, regional.numbers, game.region) : [];
      // A forma regional nativa do jogo (Rattata de Alola em Sun/Moon) é a que está na dex do jogo: fica mesmo com as
      // formas desligadas nas Preferências, no lugar da espécie (buildRegionalEntries já deixa só ela).
      return showForms ? list : list.filter((entry) => !entry.isForm || (game.region && entry.region === game.region));
    }
    // As formas regionais do roster aparecem mesmo com as formas desligadas: no Champions elas são Pokémon próprios.
    if (isChampions) return pokemonList.filter((entry) => roster.ids.has(entry.id) && (showForms || !entry.isForm || entry.region));
    if (!showForms) return pokemonList.filter((entry) => !entry.isForm);
    return formsByGeneration ? regionalFormsByGeneration(pokemonList) : pokemonList;
  }, [isRegional, isChampions, roster.ids, pokemonList, regional.numbers, game.region, showForms, formsByGeneration]);

  // Favoritos e histórico são listas de nomes; na grade viram as mesmas entradas da Pokédex,
  // na ordem da coleção (mais recentes primeiro). A busca e os filtros valem sobre a coleção.
  const showingMegas = collection === 'megas';
  const showingGmax = collection === 'gmax';
  const baseList = useMemo(() => {
    if (collection === 'all' || collection === 'megas' || collection === 'gmax') return scopedList;
    const byName = new Map(scopedList.map((entry) => [entry.name, entry]));
    const names = collection === 'favorites' ? collections.favorites : collections.history.map((visit) => visit.name);
    return names.map((name) => byName.get(name)).filter(Boolean);
  }, [collection, scopedList, collections.favorites, collections.history]);

  const filteredList = useMemo(() => applyFilters(baseList), [applyFilters, baseList]);

  // A forma base pela entrada da Pokédex ("pyroar-male" → "pyroar"); sem ela, o nome fica sem atalho.
  const resolveBase = useCallback(
    (name) => resolveFormEntry(entryByName, name) ?? entryByName.get(name.split('-')[0]) ?? null,
    [entryByName],
  );

  // Megas e Primais: a busca (Mega, forma base ou pedra) e todos os filtros ativos. Tipo, geração, raridade, grupo de
  // ovos e habilidade valem pela Mega; golpe, builds, Smogon, Gigantamax e gênero, pela forma base (utils/megas).
  const megaModule = useMegaModule(showingMegas);
  const { activeFilters, createMatcher } = pokedex;
  const megas = useMemo(() => {
    if (!showingMegas || !megaModule) return [];
    const { own, abilities, base } = megaModule.splitMegaFilters(activeFilters);
    const matchOwn = createMatcher(own);
    const matchBase = createMatcher(base);
    return megaModule.filterMegas(megaModule.MEGAS, { term: searchTerm }).filter((mega) => {
      if (!abilities.every((ability) => mega.ability === ability)) return false;
      if (!matchOwn && !matchBase) return true;
      const baseEntry = resolveBase(mega.base);
      if (!baseEntry) return false;
      return (!matchOwn || matchOwn(megaModule.megaAsEntry(mega, baseEntry))) && (!matchBase || matchBase(baseEntry));
    });
  }, [showingMegas, megaModule, activeFilters, createMatcher, searchTerm, resolveBase]);

  // Gigantamax: a busca (forma, forma base ou golpe G-Max) e todos os filtros ativos, pela forma base.
  const gmaxModule = useGmaxModule(showingGmax);
  const gmaxForms = useMemo(() => {
    if (!showingGmax || !gmaxModule) return [];
    const match = createMatcher(activeFilters);
    return gmaxModule.filterGmaxForms(gmaxModule.GMAX_FORMS, searchTerm).filter((form) => {
      if (!match) return true;
      const baseEntry = resolveBase(form.base);
      return Boolean(baseEntry) && match(baseEntry);
    });
  }, [showingGmax, gmaxModule, activeFilters, createMatcher, searchTerm, resolveBase]);
  const showingSpecial = showingMegas || showingGmax;


  // Ordenação e modo valem em todas as coleções. Os atributos base só são baixados quando a ordem ou a Lista pedem.
  const { sort, view, setSort, setView } = pokedexView;
  // Primeiro card visível antes de trocar Grade/Lista: a grade remontada volta a ele (PokemonGrid, `anchor`).
  const [viewAnchor, setViewAnchor] = useState(null);
  const changeView = useCallback((next) => {
    setViewAnchor(firstVisibleCard());
    setView(next);
  }, [setView]);
  const baseStats = useBaseStats(viewNeedsStats(pokedexView));
  const typeLanguage = useTypeLanguage();
  const sortedList = useMemo(() => sortEntries(filteredList, sort, baseStats, typeLanguage), [filteredList, sort, baseStats, typeLanguage]);
  const suggestion = useMemo(
    () => (filteredList.length === 0 ? suggestFor(baseList) : null),
    [filteredList, suggestFor, baseList],
  );

  const dexMode = Boolean(preferences.userId) && preferences.values.dex_mode;
  const registered = useMemo(
    () => (dexMode ? new Set(preferences.values.dex_registered) : null),
    [dexMode, preferences.values.dex_registered],
  );
  const registeredCount = useMemo(
    () => (registered ? pokemonList.reduce((total, entry) => total + (registered.has(entry.name) ? 1 : 0), 0) : 0),
    [registered, pokemonList],
  );
  const collectionCounts = useMemo(
    () => ({ favorites: collections.favorites.length, history: collections.history.length }),
    [collections.favorites, collections.history],
  );

  const regionalPending = !showingSpecial && isRegional && regional.status !== 'ready';
  const championsPending = !showingSpecial && isChampions && championsStatus !== 'ready';
  // Em uma coleção sem login, carregando, com falha ou vazia, um aviso ocupa o lugar da grade.
  const collectionBlocked = !regionalPending && !championsPending && collection !== 'all' && !showingSpecial && (collections.status !== 'ready' || baseList.length === 0);
  const count = showingMegas ? megas.length : showingGmax ? gmaxForms.length : regionalPending || championsPending || collectionBlocked ? 0 : filteredList.length;
  const countWords = showingMegas
    ? { singular: 'Mega encontrada', plural: 'Megas e Primais encontradas' }
    : showingGmax
      ? { singular: 'forma Gigantamax encontrada', plural: 'formas Gigantamax encontradas' }
      : { singular: 'Pokémon encontrado', plural: 'Pokémon encontrados' };
  // A barra de gerações só faz sentido na Pokédex nacional inteira, na ordem dos números.
  const showGenerations = scope === 'national' && collection === 'all' && !searchTerm.trim()
    && pokedex.activeFilters.length === 0 && sort === 'number';

  // Março Sombrio, Novembro Gelado: no mês do tema, um atalho para o tipo dele, na Pokédex sem busca nem filtro.
  const theme = useActiveTheme();
  const { typeLabel } = useTypeNames();
  const { addFilter } = pokedex;
  const monthType = showGenerations ? monthTypeFor(theme) : null;
  // No Histórico, a frase do tema que tem uma (o café, onde se volta no tempo).
  const historyLine = useThemeCopy()?.history;

  return (
    <div data-collection={collection} className="space-y-2 font-reading sm:space-y-5 lg:space-y-4">
      <HeaderToolbar>
        <ToolbarRow>
          <FiltersBar
            key={searchBarKey}
            initialQuery={searchTerm}
            onSearchChange={pokedex.setSearchTerm}
            onAddFilter={pokedex.addFilter}
            scope={scope}
            onScopeChange={pokedex.setScope}
            championsFormatId={championsFormat?.id ?? null}
            onChampionsFormatChange={pokedex.selectChampionsFormat}
            gameId={game.id}
            onGameChange={pokedex.selectGame}
            advancedOpen={pokedex.advancedOpen}
            advancedCount={pokedex.advancedCount}
            onToggleAdvanced={pokedex.toggleAdvanced}
            sort={sort}
            onSortChange={setSort}
            view={view}
            onViewChange={changeView}
            compact={collapsed}
            typesFull={typeFilterCount(pokedex.activeFilters) >= MAX_TYPE_FILTERS}
            activeFilters={pokedex.activeFilters}
            onRemoveFilter={pokedex.removeFilter}
            onClearFilters={pokedex.clearFilters}
            eggGroups={eggGroupNames}
            special={specialView}
            onToggleSpecial={toggleSpecial}
          />
        </ToolbarRow>
        {pokedex.advancedOpen && (
          <AdvancedFilters
            eggGroups={eggGroupNames}
            onAddFilter={pokedex.addFilter}
            activeFilters={pokedex.activeFilters}
            onRemoveFilter={pokedex.removeFilter}
            special={specialView}
            onToggleSpecial={toggleSpecial}
          />
        )}
      </HeaderToolbar>

      <ActiveFilters
        activeFilters={pokedex.activeFilters}
        filterStatus={pokedex.filterStatus}
        onRemoveFilter={pokedex.removeFilter}
        onClear={pokedex.clearFilters}
      />

      {isRegional && !showingSpecial && (
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          {game.dexes.length > 1 ? <DexAreaTabs dexes={game.dexes} value={dex.slug} onChange={pokedex.selectDex} /> : <span />}
          <LocationFilter game={game} activeFilters={pokedex.activeFilters} onAddFilter={pokedex.addFilter} onRemoveFilter={pokedex.removeFilter} />
        </div>
      )}
      {isRegional && showingSpecial && game.dexes.length > 1 && (
        <DexAreaTabs dexes={game.dexes} value={dex.slug} onChange={pokedex.selectDex} />
      )}

      <SectionHeading
        wideSubtitle
        asideBesideTitle
        title={showingMegas ? 'Megas e Primais' : showingGmax ? 'Gigantamax' : isRegional ? 'Pokédex Regional' : isChampions ? 'Pokédex Champions' : 'Pokédex Nacional'}
        subtitle={(
          <>
            {/*
              Só o total (e, na regional, que a numeração é a do jogo); o celular usa a forma curta e, no Histórico,
              o "Limpar histórico" à direita da contagem (do sm em diante ele fica junto às abas).
            */}
            <span className="flex items-center justify-between gap-2 sm:hidden">
              <span>
                <span className="font-semibold tabular-nums text-ink">{count}</span> {showingMegas ? 'Megas' : showingGmax ? 'formas' : 'Pokémon'}
              </span>
              <ClearHistoryLink view={collection} count={collectionCounts.history} onClearHistory={collections.clearHistory} />
            </span>
            <span className="max-sm:hidden">
              <ResultCount count={count} {...countWords} query={searchTerm} />
              {monthType && (
                <span className="text-muted">
                  {` · ${monthType.label}: `}
                  <button
                    type="button"
                    onClick={() => addFilter(createFilter('type', monthType.type))}
                    className="cursor-pointer font-semibold text-accent-text underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                  >
                    ver só o tipo {typeLabel(monthType.type)}
                  </button>
                </span>
              )}
              {historyLine && collection === 'history' && count > 0 && <span className="text-muted"> · {historyLine}</span>}
              {isRegional && !showingSpecial && <span className="text-muted"> · numeração regional</span>}
              {isChampions && !showingSpecial && championsFormat && <span className="text-muted"> · {championsFormat.label}</span>}
            </span>
            {registered && (
              <span className="mt-1 block text-muted">
                Minha dex: <span className="font-semibold tabular-nums text-ink">{registeredCount}</span> de{' '}
                <span className="tabular-nums">{pokemonList.length}</span> registrados
              </span>
            )}
          </>
        )}
        aside={(
          <CollectionTabs
            view={collection}
            onChange={pokedex.setCollection}
            counts={collectionCounts}
            onClearHistory={collections.clearHistory}
            error={collections.error}
          />
        )}
      />

      {showingGmax ? (
        gmaxModule ? (
          <Suspense fallback={<BrushLoader label="Carregando as formas Gigantamax..." className="py-16" />}>
            <GmaxGrid forms={gmaxForms} resolveBase={resolveBase} onSelectPokemon={onSelect} onClearFilters={clearSearch} />
          </Suspense>
        ) : (
          <BrushLoader label="Carregando as formas Gigantamax..." className="py-16" />
        )
      ) : showingMegas ? (
        megaModule ? (
          <Suspense fallback={<BrushLoader label="Carregando as Megas..." className="py-16" />}>
            <MegaGrid megas={megas} resolveBase={resolveBase} onSelectPokemon={onSelect} onClearFilters={clearSearch} />
          </Suspense>
        ) : (
          <BrushLoader label="Carregando as Megas..." className="py-16" />
        )
      ) : regionalPending ? (
        <RegionalNotice status={regional.status} />
      ) : championsPending ? (
        <RegionalNotice status={championsStatus} notices={CHAMPIONS_NOTICES} />
      ) : collectionBlocked ? (
        <CollectionNotice
          view={collection}
          status={collections.status}
          isEmpty={baseList.length === 0}
          onLogin={onLogin}
          onExplore={showAll}
          onRetry={collections.retry}
        />
      ) : (
        <PokemonGrid
          // Grade e Lista têm alturas de linha diferentes: trocar de modo remonta a grade com as medidas certas.
          key={view}
          pokemonList={sortedList}
          view={view}
          sort={sort}
          onSortChange={setSort}
          anchor={viewAnchor}
          showGenerations={showGenerations}
          baseStats={baseStats}
          selectedName={selectedName}
          onSelect={onSelect}
          favorites={collections.favoriteSet}
          onToggleFavorite={onToggleFavorite}
          comparedSet={comparedSet}
          onToggleCompare={onToggleCompare}
          suggestion={suggestion}
          onClearSearch={clearSearch}
          registered={registered}
          onToggleRegistered={setRegistered}
        />
      )}
    </div>
  );
}

export default memo(PokedexSection);
