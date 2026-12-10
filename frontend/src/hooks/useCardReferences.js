import { createLocalStore } from '../utils/localStore';

// Enfeites de referência nos cards do tema de aniversário (números trocados, legendas, a máscara do Heracross, a
// bandeira da pole e a mordida do Gimmighoul). Desligados por padrão; a escolha fica na Aparência, no navegador.
// As falas da ficha não dependem disto.
const store = createLocalStore({
  key: 'smearglepedia-card-references',
  // 'on' liga; sem valor (ou o 'off' de quando o padrão era ligado), desligado.
  parse: (stored) => stored === 'on',
  serialize: (next) => (next ? 'on' : null),
  fallback: false,
});

export const setCardReferences = store.set;
export const useCardReferences = store.useValue;
