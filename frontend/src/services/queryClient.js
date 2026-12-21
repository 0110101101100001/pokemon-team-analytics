import { QueryClient } from '@tanstack/react-query';

/*
  Cliente do TanStack Query: um estado de carregamento só para os hooks que leem dados (ficha, calculadora, comparação,
  Smogon, dex regional). Os serviços continuam com o cache deles (memória e IndexedDB); aqui ficam a nova tentativa
  quando a rede falha, a resposta atrasada que não sobrescreve a atual e a mesma consulta pedida por duas telas uma
  vez só.

  Os dados mudam pouco (PokéAPI, dumps da Smogon): não ficam velhos durante a visita nem são buscados de novo ao
  voltar para a aba. offlineFirst: sem internet, a consulta roda mesmo assim, para o cache do serviço responder (PWA).
  Os hooks passam este cliente direto (useQuery(opções, queryClient)), então funcionam sem provider, como nos testes.
*/
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      networkMode: 'offlineFirst',
    },
  },
});
