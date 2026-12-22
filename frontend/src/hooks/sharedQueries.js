import { fetchPokemonDetail } from '../services/api';
import { fetchSmogonNames } from '../services/smogonMeta';
import { fetchStaticJson } from '../services/staticData';

// Consultas que mais de uma tela faz, para o useQuery: a mesma chave divide a mesma resposta.

/** Um Pokémon (ou uma forma) na PokéAPI: tipos, atributos, golpes e sprites. */
export const pokemonDetailQuery = (name) => ({
  queryKey: ['pokemon-detail', name],
  queryFn: () => fetchPokemonDetail(name),
  enabled: Boolean(name),
});

/** Um arquivo de public/data; null se ele não existe. */
export const staticJsonQuery = (path) => ({ queryKey: ['static', path], queryFn: () => fetchStaticJson(path) });

/** Nomes, no formato da Smogon, de todos os Pokémon com estatísticas em algum tier. */
export const smogonNamesQuery = { queryKey: ['smogon-names'], queryFn: () => fetchSmogonNames(), retry: false };

/**
 * staleTime de um dado que junta várias respostas da PokéAPI: se uma delas faltou, ele é buscado de novo na próxima
 * abertura ou quando a rede volta.
 */
export const staleUnless = (isComplete) => ({ state }) => (state.data && !isComplete(state.data) ? 0 : Infinity);
