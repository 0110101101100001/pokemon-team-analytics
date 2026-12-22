import { QueryCache, QueryClient } from '@tanstack/react-query';

/*
  Cliente do TanStack Query: um estado de carregamento só para as telas que leem dados. Os serviços continuam com o
  cache deles (memória e IndexedDB); aqui ficam a nova tentativa quando a rede falha, a resposta atrasada que não
  sobrescreve a atual e a mesma consulta pedida por duas telas uma vez só.

  Os dados mudam pouco (PokéAPI, dumps da Smogon): não ficam velhos durante a visita nem são buscados de novo ao
  voltar para a aba. networkMode always: sem internet, a consulta roda mesmo assim, para o cache do serviço responder
  (PWA), e o que não está guardado vira erro, em vez de ficar carregando. Quando a rede volta, só essas são refeitas.
  As consultas ao Supabase usam retry: false: o cliente dele já repete sozinho a leitura que falha, por 7 segundos.
  Os hooks passam este cliente direto (useQuery(opções, queryClient)), então funcionam sem provider, como nos testes.
*/
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => console.warn('Consulta sem resposta:', query.queryKey, error),
  }),
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      networkMode: 'always',
    },
  },
});

// Quem faria isto é o QueryClientProvider: sem mount, o cliente não ouve a volta da rede (refetchOnReconnect).
queryClient.mount();
