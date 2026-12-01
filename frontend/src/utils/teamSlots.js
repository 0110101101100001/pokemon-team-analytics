// Vaga no time, separada de teamScore.js: o App usa só isto, e o cálculo do time fica fora do pacote inicial.
export const TEAM_SIZE = 6;

export const speciesOf = (pokemon) => pokemon.species ?? pokemon.name;

/** Se o Pokémon pode entrar no time: há vaga e a espécie ainda não está nele. Devolve 'ok', 'full' ou 'taken'. */
export function teamSlotFor(team, pokemon) {
  if (team.some((member) => speciesOf(member) === speciesOf(pokemon))) return 'taken';
  return team.length >= TEAM_SIZE ? 'full' : 'ok';
}
