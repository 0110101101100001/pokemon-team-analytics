import { fetchItemIndex, fetchPokemonDetail } from '../services/api';
import { fetchGameLocations } from '../services/gameLocations';
import { fetchSmogonNames } from '../services/smogonMeta';
import { fetchStaticJson } from '../services/staticData';
import { loadFuzzySearch } from '../utils/search';

// Consultas que mais de uma tela faz, para o useQuery: a mesma chave divide a mesma resposta.

/** Um Pokémon (ou uma forma) na PokéAPI: tipos, atributos, golpes e sprites. */
export const pokemonDetailQuery = (name) => ({
  queryKey: ['pokemon-detail', name],
  queryFn: () => fetchPokemonDetail(name),
  enabled: Boolean(name),
});

/** Um arquivo de public/data; null se ele não existe. */
export const staticJsonQuery = (path) => ({ queryKey: ['static', path], queryFn: () => fetchStaticJson(path) });

/** Os itens relevantes, com a categoria e o bolso de cada um. */
export const itemIndexQuery = { queryKey: ['item-index'], queryFn: () => fetchItemIndex() };

/** Os locais do jogo (id de data/games.js) e os Pokémon de cada um; [] se a PokéAPI não tem os encontros dele. */
export const gameLocationsQuery = (gameId) => ({
  queryKey: ['game-locations', gameId],
  queryFn: () => fetchGameLocations(gameId),
  enabled: Boolean(gameId),
});

/** true quando a busca com tolerância a erros (utils/search) já pode ser usada. */
export const fuzzySearchQuery = { queryKey: ['fuzzy-search'], queryFn: () => loadFuzzySearch() };

/** Nomes, no formato da Smogon, de todos os Pokémon com estatísticas em algum tier. */
export const smogonNamesQuery = { queryKey: ['smogon-names'], queryFn: () => fetchSmogonNames(), retry: false };

/**
 * staleTime de um dado que junta várias respostas da PokéAPI: se uma delas faltou, ele é buscado de novo na próxima
 * abertura ou quando a rede volta.
 */
export const staleUnless = (isComplete) => ({ state }) => (state.data && !isComplete(state.data) ? 0 : Infinity);
