import { readTheme, useActiveTheme } from './activeTheme';
import { BERSERK_COPY, BERSERK_THEME } from './berserk';
import { COFFEE_COPY, COFFEE_THEME } from './coffee';
import { FORCE_COPY, FORCE_THEME } from './force';
import { HORROR_COPY, HORROR_THEME } from './horror';
import { ILLUSION_COPY, ILLUSION_THEME } from './illusion';
import { MAGMA_COPY, MAGMA_THEME } from './magma';
import { MAJORA_COPY, MAJORA_THEME } from './majora';
import { PETROVA_COPY, PETROVA_THEME } from './petrova';
import { STARRY_COPY, STARRY_THEME } from './starry';
import { UNDERGROUND_COPY, UNDERGROUND_THEME } from './underground';
import { NIGHTS_COPY, NIGHTS_THEME } from './whiteNights';

/*
  Textos dos temas especiais que vêm de livros, filmes, mangá, jogos, futebol, pintura e música. Valem só com o tema ativo e trocam o texto normal,
  sem somar frases; tema sem entrada aqui usa os de sempre. Cada entrada:
  - speaker e lines: quem fala no lugar da dica das buscas sem resultado, e as falas (uma sorteada);
  - notFound: título, descrição e, se mudar, o rótulo do botão da 404; networkError: título do erro de rede;
  - favorite, joined, full e saved: avisos ao favoritar, ao pôr no time, com o time cheio e ao salvar uma build;
  - history (opcional): o que entra depois da contagem, no Histórico da Pokédex.
*/
const COPY = {
  [PETROVA_THEME]: PETROVA_COPY,
  [NIGHTS_THEME]: NIGHTS_COPY,
  [UNDERGROUND_THEME]: UNDERGROUND_COPY,
  [COFFEE_THEME]: COFFEE_COPY,
  [FORCE_THEME]: FORCE_COPY,
  [HORROR_THEME]: HORROR_COPY,
  [BERSERK_THEME]: BERSERK_COPY,
  [MAJORA_THEME]: MAJORA_COPY,
  [MAGMA_THEME]: MAGMA_COPY,
  [STARRY_THEME]: STARRY_COPY,
  [ILLUSION_THEME]: ILLUSION_COPY,
};

/** Os textos do tema ativo, ou null (fora do React: avisos, cliques). */
export const themeCopy = () => COPY[readTheme()] ?? null;

/** O mesmo, como hook: troca na hora em que o tema muda. */
export const useThemeCopy = () => COPY[useActiveTheme()] ?? null;

// Buscas e filtros sem resultado (copy/states.js) em que o personagem do tema fala. Favoritos, histórico, times e builds
// vazios ficam de fora: ali a dica ensina a usar.
export const SEARCH_STATES = new Set([
  'pokedexSearch', 'dexSearch', 'buildsFiltered', 'league', 'moves', 'contest', 'specialMoves', 'abilities', 'items',
  'berries', 'machines', 'megas', 'gmax',
]);
