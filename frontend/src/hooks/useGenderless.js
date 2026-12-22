import { useQuery } from '@tanstack/react-query';
import { fetchGenderlessSpecies } from '../services/api';
import { queryClient } from '../services/queryClient';

const NONE = new Set();

/** Espécies sem gênero (Set de nomes); null enquanto carrega e vazio se a busca falhar. */
export function useGenderless() {
  const { data, isError } = useQuery({ queryKey: ['genderless'], queryFn: () => fetchGenderlessSpecies() }, queryClient);
  return data ?? (isError ? NONE : null);
}
