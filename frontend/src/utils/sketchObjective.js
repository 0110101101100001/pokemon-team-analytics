import { createFitScorer } from './archetypes';
import { answerProfile, scoreProfiles } from './gauntlet';
import { speciesOf } from './teamScore';

/*
  Objetivo do esboço: nota do teste do meta (0–100) + FIT_WEIGHT × encaixe no estilo (0–1).
  Com 100, as duas notas do card pesam igual: 1 ponto percentual de estilo vale 1 ponto do teste do meta.
  Com 25, uma busca que de fato maximiza o objetivo trocava as walls do Stall por atacantes e enchia o Trick Room
  de Pokémon rápidos: o teste do meta não simula Trick Room nem desgaste, então só o estilo segura esses planos.
*/
export const FIT_WEIGHT = 100;

/** Objetivo que ordena as variações e as edições, a partir das notas completas (runGauntlet e archetypeFit). */
export const teamObjective = (gauntlet, fit) => gauntlet.score + FIT_WEIGHT * fit.score;

/**
 * O mesmo objetivo para a busca, que avalia dezenas de milhares de times por plano:
 * - `profileOf(pokemon)`: o perfil do Pokémon, calculado uma vez (respostas às ameaças do teste do meta,
 *   penalidade de Stealth Rock e traços do estilo, ver answerProfile e createFitScorer);
 * - `score(profiles)`: o objetivo do time, o mesmo número de teamObjective(runGauntlet, archetypeFit);
 * - `missingRequired(profiles)`: quantas funções obrigatórias do estilo faltam.
 * `memberOf(pokemon)` monta o membro do teste do meta com o set que ele vai usar. Sem `gauntlet`, só o estilo conta.
 */
export function createObjective({ archetype, meta, gauntlet = null, memberOf = null }) {
  const fit = createFitScorer(archetype, meta);
  const setter = archetype.weather && `weather:${archetype.weather}`;
  const profiles = new Map();

  function profileOf(pokemon) {
    const member = gauntlet ? memberOf(pokemon) : null;
    const key = member?.key ?? pokemon.name;
    let profile = profiles.get(key);
    if (!profile) {
      profile = {
        pokemon,
        species: speciesOf(pokemon),
        types: pokemon.types,
        // Em um estilo de clima, o setter não conta como Pokémon em comum entre variações.
        setter: Boolean(setter && meta.roles?.get(pokemon.name)?.has(setter)),
        ...(gauntlet ? answerProfile(gauntlet, member) : { codes: null, hazard: 0 }),
        ...fit.traitsOf(pokemon),
      };
      profiles.set(key, profile);
    }
    return profile;
  }

  return {
    profileOf,
    score: (team) => (gauntlet ? scoreProfiles(gauntlet, team) : 0) + FIT_WEIGHT * fit.score(team),
    missingRequired: fit.missingRequired,
  };
}
