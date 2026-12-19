import { baseSpecies, fetchChampionsBuilds, isMega } from '../services/championsMeta';
import { loadBattleData } from './battleData';
import { fetchChampionsSet } from './defaultSpread';
import { MEGAS } from './megas';
import { SAVED_TEAM_NAME_MAX } from './savedTeams';
import { setFromBuild, toPokeApiSlug } from './sketchSets';
import { pointsFromSet, toChampionsSet } from './teamRules';
import { createBattleSet } from './stats';

const STONE_BY_MEGA = new Map(MEGAS.map((mega) => [mega.name, mega.stone]));
const toSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** "Jogador · Evento", no limite de nome dos times salvos. */
export function tournamentTeamName(team) {
  const name = [team.player, team.event].filter(Boolean).join(' · ') || 'Time de torneio';
  return name.length > SAVED_TEAM_NAME_MAX ? `${name.slice(0, SAVED_TEAM_NAME_MAX - 1)}…` : name;
}

/** Build do Pikalytics que vale para o membro: a da Mega Stone, para uma Mega; senão a primeira sem Mega Stone. */
function buildFor(name, builds, stone) {
  if (stone) return builds.find((build) => toPokeApiSlug(build.item ?? '') === stone) ?? null;
  const stones = new Set(MEGAS.map((mega) => mega.stone));
  return builds.find((build) => !stones.has(toPokeApiSlug(build.item ?? ''))) ?? null;
}

/**
 * Membro de um time de torneio → membro do Team Builder no Champions. A Mega entra como a espécie base segurando a
 * Mega Stone, como no jogo. Item, habilidade e golpes vêm da build mais usada no Pikalytics; natureza e pontos, do
 * spread mais usado no Smogon. Sem dados, o set fica vazio (com a Mega Stone, se for o caso).
 */
async function memberOf(name, entryOf, formatId, battleData) {
  const species = baseSpecies(name);
  const entry = entryOf(species) ?? entryOf(name);
  if (!entry) return null;
  const stone = isMega(name) ? STONE_BY_MEGA.get(toSlug(name)) ?? null : null;
  const [builds, usage] = await Promise.all([
    fetchChampionsBuilds(`${formatId}|${species}`).catch(() => []),
    fetchChampionsSet(entry, formatId).catch(() => null),
  ]);
  const build = buildFor(name, builds, stone);
  const set = build ? setFromBuild(build, battleData) : { ...createBattleSet(), ...(usage?.item && { item: usage.item, ability: usage.ability, moves: usage.moves }) };
  if (stone) set.item = stone;
  if (usage?.nature) set.nature = usage.nature;
  return { ...entry, set: toChampionsSet(set, usage?.statPoints ? pointsFromSet({ statPoints: usage.statPoints }) : undefined) };
}

/** Os até 6 membros de um time de torneio, prontos para `toStoredTeam`. Quem não está na grade fica de fora. */
export async function championsTeamMembers(team, entryOf, formatId) {
  const battleData = await loadBattleData();
  const members = await Promise.all(team.pokemon.map((member) => memberOf(member.name, entryOf, formatId, battleData)));
  return members.filter(Boolean);
}
