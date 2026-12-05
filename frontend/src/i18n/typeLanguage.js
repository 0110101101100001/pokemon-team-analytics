import { createLocalStore } from '../utils/localStore';
import { typeAbbreviation, typeLabel } from './labels';

/*
  Idioma dos nomes dos tipos: 'pt' (padrão, "Fogo") ou 'en' ("Fire"). Fica nas Preferências e é guardado no navegador,
  como o idioma dos textos da PokéAPI. Componentes pegam os nomes por useTypeNames, que renderiza de novo quando a
  escolha muda; código fora do React recebe o idioma como parâmetro.
*/

export const TYPE_LANGUAGES = ['pt', 'en'];

const store = createLocalStore({
  key: 'smearglepedia-type-language',
  parse: (stored) => (stored === 'en' ? 'en' : 'pt'),
  serialize: (next) => (next === 'en' ? 'en' : null),
  fallback: 'pt',
});

export const getTypeLanguage = store.get;
export const setTypeLanguage = store.set;
export const useTypeLanguage = store.useValue;

const NAMES = Object.fromEntries(TYPE_LANGUAGES.map((language) => [language, Object.freeze({
  language,
  typeLabel: (type) => typeLabel(type, language),
  typeAbbreviation: (type) => typeAbbreviation(type, language),
})]));

/** { language, typeLabel(type), typeAbbreviation(type) } no idioma das Preferências; o objeto só muda com o idioma. */
export function useTypeNames() {
  return NAMES[useTypeLanguage()];
}
