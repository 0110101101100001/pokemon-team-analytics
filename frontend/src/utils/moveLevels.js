// Na PokéAPI, o golpe aprendido ao evoluir vem "por nível" com nível 0. Nas listas ele fica depois dos de nível 1.
export const EVOLUTION_LEVEL = 0;

/** Chave de ordenação do nível: 1, evolução, 2, 3...; sem nível (null) vai para o fim. */
export const levelOrder = (level) => (level == null ? Infinity : level === EVOLUTION_LEVEL ? 1.5 : level);
