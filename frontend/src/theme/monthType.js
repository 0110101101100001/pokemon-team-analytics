/*
  O tipo do mês: no mês do tema e com ele ativo, a Pokédex sem busca nem filtro ganha um atalho para o tipo do Pokémon
  dele. Mês (0 = janeiro) do relógio do navegador.
*/
const MONTH_TYPES = {
  nickit: { month: 2, type: 'dark', label: 'Março Sombrio' },
  eevee: { month: 4, type: 'normal', label: 'Maio Normal' },
  chandelure: { month: 7, type: 'ghost', label: 'Agosto Fantasma' },
  mimikyu: { month: 9, type: 'ghost', label: 'Outubro Fantasma' },
  'mr-rime': { month: 10, type: 'ice', label: 'Novembro Gelado' },
};

/** { type, label } do tema na data dada (hoje, sem argumento), ou null. */
export const monthTypeFor = (theme, date = new Date()) => {
  const entry = MONTH_TYPES[theme];
  return entry?.month === date.getMonth() ? entry : null;
};
