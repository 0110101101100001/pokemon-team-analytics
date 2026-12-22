import { queryClient } from '../services/queryClient';
import { fetchSavedTeams } from '../services/userData';
import { BUILDS_PAGE, fetchBuildSpecies, fetchBuilds } from '../services/userBuilds';
import { createProfile, fetchProfile } from '../services/userProfile';
import {
  DEFAULT_PROFILE_ICON_STYLE, DEFAULT_PROFILE_POKEMON, isProfileIconStyle, isProfilePokemonId,
} from '../utils/profilePokemon';

/*
  Dados da conta para o useQuery. A chave leva o id do usuário, e sair da conta apaga todos (forgetAccount).
  staleTime 0: a conta pode ter mudado em outro aparelho, então a tela que abre mostra o que já veio e busca de novo.
*/
const accountKey = (userId, ...path) => ['account', userId, ...path];

const accountQuery = (queryKey, queryFn) => ({
  queryKey,
  queryFn,
  enabled: Boolean(queryKey[1]),
  staleTime: 0,
  retry: false,
});

export const savedTeamsQuery = (userId) => accountQuery(accountKey(userId, 'teams'), () => fetchSavedTeams(userId));

/** As builds mais recentes (até 50). */
export const savedBuildsQuery = (userId) => accountQuery(accountKey(userId, 'builds', 'latest'), () => fetchBuilds(userId));

export const buildSpeciesQuery = (userId) =>
  accountQuery(accountKey(userId, 'builds', 'species'), () => fetchBuildSpecies(userId));

/** Todas as builds, uma página por vez, para o useInfiniteQuery. `filters`: { query, species }. */
export const buildPagesQuery = (userId, filters) => ({
  ...accountQuery(
    accountKey(userId, 'builds', 'pages', filters),
    ({ pageParam: offset }) => fetchBuilds(userId, { ...filters, offset }),
  ),
  initialPageParam: 0,
  getNextPageParam: (last, pages) => (last.hasMore ? pages.length * BUILDS_PAGE : undefined),
});

export const DEFAULT_PROFILE = { id: DEFAULT_PROFILE_POKEMON, style: DEFAULT_PROFILE_ICON_STYLE };

/**
 * O ícone do perfil, { id, style }. A primeira visita cria a linha da conta com o padrão. É lido uma vez: depois disso
 * vale a escolha feita aqui, que o useProfilePokemon grava no banco.
 */
export const profileQuery = (userId) => ({
  ...accountQuery(accountKey(userId, 'profile'), async () => {
    const profile = await fetchProfile(userId);
    if (!profile) createProfile(userId, DEFAULT_PROFILE.id).catch((error) => console.warn('Perfil não criado:', error));
    return {
      id: isProfilePokemonId(profile?.pokemonId) ? profile.pokemonId : DEFAULT_PROFILE.id,
      style: isProfileIconStyle(profile?.iconStyle) ? profile.iconStyle : DEFAULT_PROFILE.style,
    };
  }),
  staleTime: Infinity,
});

/** Depois de salvar ou apagar: busca de novo as listas abertas e termina quando elas chegam. */
export const refreshTeams = (userId) => queryClient.invalidateQueries({ queryKey: accountKey(userId, 'teams') });
export const refreshBuilds = (userId) => queryClient.invalidateQueries({ queryKey: accountKey(userId, 'builds') });

/** Ao sair da conta: nada dela fica na memória para quem entrar depois. */
export const forgetAccount = () => queryClient.removeQueries({ queryKey: ['account'] });
