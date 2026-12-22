import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { championsFormatsQuery } from './championsQueries';

const NONE = [];

/**
 * Formatos do Pokémon Champions com dados, carregados só quando `enabled` (o modo Champions foi escolhido).
 * { formats: null enquanto carrega, [] sem dados importados; error }.
 */
export function useChampionsFormats(enabled = true) {
  const { data = null, isError } = useQuery({ ...championsFormatsQuery, enabled }, queryClient);
  return { formats: isError ? NONE : data, error: isError };
}
