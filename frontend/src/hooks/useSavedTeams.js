import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { savedTeamsQuery } from './accountQueries';

const NO_TEAMS = [];

/** Times salvos do usuário logado, do mais recente para o mais antigo; [] sem conta, ou enquanto não chegam. */
export function useSavedTeams(session) {
  const { data: teams = NO_TEAMS } = useQuery(savedTeamsQuery(session?.user?.id ?? null), queryClient);
  return teams;
}
