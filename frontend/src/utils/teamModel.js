import { entriesBySmogonName } from './champions';
import { MEGAS } from './megas';
import { resolveSmogonName } from './smogon';
import { teamSlotFor } from './teamSlots';

const MEGA_BY_STONE = new Map(MEGAS.map((mega) => [mega.stone, mega]));

/**
 * Nome do membro nos dados da Smogon (`known`), ou null se ele não aparece neles. Com a Mega Stone, vale o da Mega
 * ("Charizard-Mega-Y"), que a Smogon conta à parte.
 */
function smogonNameOf(member, known) {
  const mega = MEGA_BY_STONE.get(member.set?.item);
  const holds = mega && [member.name, member.species].includes(mega.base);
  const form = holds && { name: mega.name, species: member.species, isForm: true };
  return (form && resolveSmogonName(form, known)) || resolveSmogonName(member, known);
}

/** Os nomes que o modelo recebe: os membros com dados no tier ou formato. */
export const modelNames = (team, known) => team.map((member) => smogonNameOf(member, known)).filter(Boolean);

/**
 * Resposta de /api/recommend → sugestões para a lista: a entrada da pool, a nota de 0 a 100 e os motivos. Ficam de fora
 * quem não está na pool e as espécies que o time já tem; as duas Megas de uma espécie viram uma linha só.
 */
export function modelSuggestions(response, team, pool, limit) {
  const rows = [response?.recommended, ...(response?.alternatives ?? [])].filter(Boolean);
  const entryOf = entriesBySmogonName(pool, rows.map((row) => row.name));
  const teamTypes = new Set(team.flatMap((member) => member.types));
  const suggestions = new Map();
  for (const row of rows) {
    const pokemon = entryOf(row.name);
    if (!pokemon || suggestions.has(pokemon.id) || teamSlotFor(team, pokemon) !== 'ok') continue;
    suggestions.set(pokemon.id, {
      pokemon,
      score: Math.round(row.confidence_score * 100),
      reasons: {
        usage: row.usage_percent,
        core: row.synergy_with,
        newTypes: pokemon.types.filter((type) => !teamTypes.has(type)),
      },
    });
  }
  return [...suggestions.values()].slice(0, limit);
}
