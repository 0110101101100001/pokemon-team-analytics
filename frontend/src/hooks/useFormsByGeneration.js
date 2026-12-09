import { createLocalStore } from '../utils/localStore';

// Formas regionais na geração da região (Rattata de Alola em Alola) em vez de junto da espécie. Preferência guardada
// no navegador; só vale com as formas alternativas na grade.
const store = createLocalStore({
  key: 'smearglepedia-forms-by-generation',
  parse: (stored) => stored === '1',
  serialize: (next) => (next ? '1' : null),
  fallback: false,
});

export const setFormsByGeneration = store.set;
export const useFormsByGeneration = store.useValue;
