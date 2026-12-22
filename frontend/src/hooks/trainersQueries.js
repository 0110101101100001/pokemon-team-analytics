import { queryClient } from '../services/queryClient';
import { fetchTrainers } from '../services/trainers';

const TRAINERS_KEY = ['trainers'];

/** Treinadores da Liga, sem os times. A lista guardada aparece na hora; se o banco mandar outra, ela entra no lugar. */
export const trainersQuery = {
  queryKey: TRAINERS_KEY,
  queryFn: () => fetchTrainers((trainers) => queryClient.setQueryData(TRAINERS_KEY, trainers)),
  retry: false,
};
