import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { savedBuildsQuery } from './accountQueries';

const NO_ROWS = [];

/** As builds mais recentes da conta (até 50), buscadas só quando `active`. `status`: 'loading', 'ready' ou 'error'. */
export function useSavedBuilds(userId, active) {
  const { data, isError, refetch } = useQuery({ ...savedBuildsQuery(userId), enabled: Boolean(userId && active) }, queryClient);
  return { status: data ? 'ready' : isError ? 'error' : 'loading', rows: data?.rows ?? NO_ROWS, refetch };
}
