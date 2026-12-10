import { createLocalStore } from '../utils/localStore';

// Enfeites de referência nos cards do tema de aniversário (números trocados, legendas, a máscara do Heracross, a
// bandeira da pole e a mordida do Gimmighoul). Ligados por padrão; a escolha fica na Aparência, no navegador.
// As falas da ficha não dependem disto.
const store = createLocalStore({
  key: 'smearglepedia-card-references',
  parse: (stored) => stored !== 'off',
  serialize: (next) => (next ? null : 'off'),
  fallback: true,
});

export const setCardReferences = store.set;
export const useCardReferences = store.useValue;
