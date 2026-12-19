import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchPokemonIdsLearningMove, fetchPokemonIdsWithAbility } from '../services/api';
import { DEFAULT_GAME_ID, gameById } from '../data/games';
import { CHAMPIONS_FILTER, FIXED_FILTERS, LOCATION_FILTER, createFiltersMatcher, filterKey, filterPokedex, withFilter } from '../utils/filters';
import { fetchGameLocations, locationPokemonIds } from '../services/gameLocations';
import { createSearch, createSearchIndex, loadFuzzySearch, suggestName } from '../utils/search';
import { fetchPokemonIdsWithBuilds } from '../utils/smogonSets';
import { fetchSmogonNames } from '../services/smogonMeta';
import { fetchChampionsRoster } from '../services/championsMeta';
import { buildSmogonBadgeMap } from '../utils/smogon';
import { usePreferences } from '../preferences/usePreferences';

// Filtros resolvidos sob demanda: cada um devolve o Set de ids de Pokémon que o cumprem.
// Recebem o valor do filtro e as entradas da grade.
const REMOTE_FILTERS = {
  ability: fetchPokemonIdsWithAbility,
  move: fetchPokemonIdsLearningMove,
  builds: (_value, entries) => fetchPokemonIdsWithBuilds(entries),
  // Local da Pokédex regional ("<jogo>|<local>"): os Pokémon que aparecem selvagens nele.
  [LOCATION_FILTER]: (value, entries) => {
    const [gameId, slug] = value.split('|');
    return fetchGameLocations(gameId).then((locations) => locationPokemonIds(locations.find((l) => l.slug === slug), entries));
  },
  // Roster legal de um formato do Champions, casado com a grade pelos mesmos nomes do Showdown da Smogon.
  [CHAMPIONS_FILTER]: (formatId, entries) => fetchChampionsRoster(formatId).then((roster) => {
    if (roster.length === 0) throw new Error('Roster do Champions ainda não importado.');
    const legal = buildSmogonBadgeMap(entries, roster.map((row) => row.pokemon));
    return new Set(entries.filter((entry) => legal[entry.name]).map((entry) => entry.id));
  }),
  // Com ou sem estatísticas de uso: a mesma lista de nomes da Smogon que marcava os cards.
  smogon: (value, entries) => fetchSmogonNames().then((names) => {
    const withStats = buildSmogonBadgeMap(entries, names);
    return new Set(entries.filter((entry) => Boolean(withStats[entry.name]) === (value === 'with')).map((entry) => entry.id));
  }),
};
const ADVANCED_TYPES = new Set(['ability', 'move', 'eggGroup', CHAMPIONS_FILTER, ...Object.keys(FIXED_FILTERS)]);

/**
 * Estado dos filtros da Pokédex: busca, filtros ativos, coleção e o recorte nacional/regional.
 * Vive no App, e não na seção, para o usuário reencontrar a Pokédex como deixou ao voltar de outra aba.
 */
export function usePokedexFilters(pokemonList) {
  // Vem do FiltersBar já com debounce: digitar não re-renderiza a seção a cada tecla.
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState([]);
  // filterKey → Set de ids (resolvido) | "loading" | "error"
  const [remoteFilterSets, setRemoteFilterSets] = useState({});
  const [advancedOpen, setAdvancedOpen] = useState(false);
  // "all" | "favorites" | "history" | "megas" (esta última, ligada nos filtros avançados, mostra a grade das Megas)
  const [collection, setCollection] = useState('all');
  // "national" | "regional"
  const [scope, setScope] = useState('national');
  const [gameId, setGameId] = useState(DEFAULT_GAME_ID);
  const [dexSlug, setDexSlug] = useState(null);

  const pokemonListRef = useRef(pokemonList);
  pokemonListRef.current = pokemonList;

  const addFilter = useCallback((filter) => {
    const key = filterKey(filter);
    setActiveFilters((prev) => withFilter(prev, filter));

    const resolve = REMOTE_FILTERS[filter.type];
    if (!resolve) return;
    setRemoteFilterSets((prev) => (prev[key] instanceof Set ? prev : { ...prev, [key]: 'loading' }));
    resolve(filter.value, pokemonListRef.current)
      .then((ids) => setRemoteFilterSets((prev) => ({ ...prev, [key]: ids })))
      .catch(() => setRemoteFilterSets((prev) => ({ ...prev, [key]: 'error' })));
  }, []);

  const removeFilter = useCallback((key) => {
    setActiveFilters((prev) => prev.filter((f) => filterKey(f) !== key));
  }, []);

  const clearFilters = useCallback(() => setActiveFilters([]), []);

  const toggleAdvanced = useCallback(() => setAdvancedOpen((open) => !open), []);

  const selectGame = useCallback((id) => {
    setGameId(id);
    setDexSlug(null);
  }, []);

  // O filtro de local é de um jogo da Pokédex regional: sai ao trocar de jogo ou voltar à Nacional.
  useEffect(() => {
    setActiveFilters((prev) => {
      const kept = prev.filter((f) => f.type !== LOCATION_FILTER || (scope === 'regional' && f.value.startsWith(`${gameId}|`)));
      return kept.length === prev.length ? prev : kept;
    });
  }, [scope, gameId]);

  // O fuzzy chega com a primeira busca; a busca em curso é refeita quando ele fica disponível.
  const [fuzzyReady, setFuzzyReady] = useState(false);
  const hasSearch = searchTerm.trim() !== '';
  useEffect(() => {
    if (!hasSearch || fuzzyReady) return undefined;
    let active = true;
    loadFuzzySearch().then((ready) => active && ready && setFuzzyReady(true));
    return () => { active = false; };
  }, [hasSearch, fuzzyReady]);

  // Montado uma vez por lista, não a cada tecla.
  const searchIndex = useMemo(() => createSearchIndex(pokemonList), [pokemonList]);
  const search = useMemo(
    () => createSearch(searchIndex, searchTerm),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fuzzyReady refaz a busca com o fuzzy já carregado
    [searchIndex, searchTerm, fuzzyReady],
  );
  // Sem as formas na grade, o filtro de região mostra as espécies que têm a forma (utils/filters).
  const formsShown = usePreferences().values.show_forms;
  const matchesFilters = useMemo(
    () => createFiltersMatcher(activeFilters, remoteFilterSets, { formsShown }),
    [activeFilters, remoteFilterSets, formsShown],
  );

  // Predicado de uma parte dos filtros ativos, com os mesmos Sets remotos (a grade das Megas divide os filtros).
  const createMatcher = useCallback(
    (filters) => createFiltersMatcher(filters, remoteFilterSets, { formsShown }),
    [remoteFilterSets, formsShown],
  );

  const applyFilters = useCallback(
    (list) => filterPokedex(list, { search, matchesFilters }),
    [search, matchesFilters],
  );

  // Busca sem resultado: o nome mais parecido entre os que passam nos outros filtros.
  const suggestFor = useCallback((list) => {
    if (!search) return null;
    const allowed = new Set((matchesFilters ? list.filter(matchesFilters) : list).map((entry) => entry.name));
    return suggestName(searchIndex, searchTerm, allowed);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- idem: a sugestão depende do fuzzy carregado
  }, [search, matchesFilters, searchIndex, searchTerm, fuzzyReady]);

  const filterStatus = useMemo(() => {
    const status = {};
    for (const [key, value] of Object.entries(remoteFilterSets)) {
      if (typeof value === 'string') status[key] = value;
    }
    return status;
  }, [remoteFilterSets]);

  const advancedCount = useMemo(
    () => activeFilters.filter((f) => ADVANCED_TYPES.has(f.type)).length,
    [activeFilters],
  );

  return useMemo(() => {
    const game = gameById(gameId);
    return {
      searchTerm,
      setSearchTerm,
      activeFilters,
      addFilter,
      removeFilter,
      clearFilters,
      filterStatus,
      applyFilters,
      createMatcher,
      suggestFor,
      advancedOpen,
      advancedCount,
      toggleAdvanced,
      collection,
      setCollection,
      scope,
      setScope,
      game,
      selectGame,
      dex: game.dexes.find((dex) => dex.slug === dexSlug) ?? game.dexes[0],
      selectDex: setDexSlug,
    };
  }, [
    searchTerm, activeFilters, addFilter, removeFilter, clearFilters, filterStatus, applyFilters, createMatcher, suggestFor,
    advancedOpen, advancedCount, toggleAdvanced, collection, scope, gameId, dexSlug, selectGame,
  ]);
}
