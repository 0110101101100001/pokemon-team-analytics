import { createLocalStore } from '../utils/localStore';

/*
  Economia de dados: com ela, a grade usa sempre a pixel art, a ficha abre no sprite 2D parado e o shiny e as costas
  não são baixados antes do clique. Depende do aparelho e da rede, então fica guardada no navegador (Preferências);
  sem escolha salva, segue o modo de economia de dados do próprio navegador (navigator.connection.saveData).
*/

const store = createLocalStore({
  key: 'smearglepedia-data-saver',
  parse: (stored) => (stored === 'on' || stored === 'off'
    ? stored === 'on'
    : Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData)),
  serialize: (on) => (on ? 'on' : 'off'),
  fallback: false,
});

export const isDataSaverOn = store.get;
export const setDataSaver = store.set;
export const useDataSaver = store.useValue;

/**
 * O estilo de sprite que vale de fato: com a economia de dados, sempre a pixel art ('2d'); senão, o escolhido.
 */
export const spriteStyleFor = (chosen, saver = isDataSaverOn()) => (saver ? '2d' : chosen);
