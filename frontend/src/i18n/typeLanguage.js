import { createLocalStore } from '../utils/localStore';

/*
  Idioma dos nomes dos tipos: 'pt' (padrão, "Fogo") ou 'en' ("Fire"). Fica nas Preferências e é guardado no navegador,
  como o idioma dos textos da PokéAPI. typeLabel (labels.js) lê o idioma atual; os componentes chamam useTypeLanguage,
  que também os faz renderizar de novo quando a escolha muda.
*/

const store = createLocalStore({
  key: 'smearglepedia-type-language',
  parse: (stored) => (stored === 'en' ? 'en' : 'pt'),
  serialize: (next) => (next === 'en' ? 'en' : null),
  fallback: 'pt',
});

export const getTypeLanguage = store.get;
export const setTypeLanguage = store.set;
export const useTypeLanguage = store.useValue;
