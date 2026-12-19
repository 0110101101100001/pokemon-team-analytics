import { loadBattleData } from './battleData';
import { fetchChampionsSet } from './defaultSpread';
import { SAVED_TEAM_NAME_MAX } from './savedTeams';
import { setFromBuild } from './sketchSets';
import { EMPTY_POINTS, toChampionsSet } from './teamRules';

// Times de torneio do Limitless (champions_teams): cada membro já vem com o set da lista pública, no nome do
// Showdown. `species` é o Pokémon antes de megaevoluir; a Mega Stone está no item e a forma Mega em `form`.

const toId = (text) => (text ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** "Jogador · Evento", no limite de nome dos times salvos. */
export function tournamentTeamName(team) {
  const name = [team.player_name, team.tournament?.name].filter(Boolean).join(' · ') || 'Time de torneio';
  return name.length > SAVED_TEAM_NAME_MAX ? `${name.slice(0, SAVED_TEAM_NAME_MAX - 1)}…` : name;
}

/** Texto de importação do Showdown. A Mega entra como a espécie com a Mega Stone, como o Showdown espera. */
export function showdownPaste(team) {
  return team.pokemon.map((member) => [
    member.item ? `${member.species} @ ${member.item}` : member.species,
    member.ability && `Ability: ${member.ability}`,
    'Level: 50',
    member.nature && `${member.nature} Nature`,
    ...member.moves.map((move) => `- ${move}`),
  ].filter(Boolean).join('\n')).join('\n\n');
}

/**
 * Os times com o arquétipo e com o Pokémon. O nome vale em parte e pela espécie ou pela forma: "rilla" acha a
 * Rillaboom e "Charizard" acha as Megas.
 */
export function filterTeams(teams, { archetype = '', pokemon = '' } = {}) {
  const wanted = toId(pokemon);
  const matches = (member) => toId(member.species).includes(wanted) || toId(member.form).includes(wanted);
  return teams.filter((team) => (!archetype || team.archetypes.includes(archetype))
    && (!wanted || team.pokemon.some(matches)));
}

/** "hoje", "ontem", "há 3 dias", "há 2 semanas", contados do começo do dia. */
export function daysAgo(date, now = new Date()) {
  const day = (value) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.max(0, Math.round((day(now) - day(new Date(date))) / 86_400_000));
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 14) return `há ${days} dias`;
  return `há ${Math.floor(days / 7)} semanas`;
}

/** 1 → "campeão", 2 → "2º lugar", sem colocação publicada → null. */
export function placingLabel(placing) {
  if (!placing) return null;
  return placing === 1 ? 'campeão' : `${placing}º lugar`;
}

/**
 * Pontos de atributo do membro. O Limitless não publica pontos: uma build da aba Uso já traz os do Smogon; um membro de
 * time usa o spread mais usado no Smogon quando a natureza é a mesma da lista. Sem isso, ficam zerados.
 */
async function pointsOf(member, entry, nature, formatId) {
  if (member.points) return member.points;
  const usage = await fetchChampionsSet(entry, formatId).catch(() => null);
  return usage?.statPoints && usage.nature === nature ? usage.statPoints : null;
}

/** Membro do time de torneio (ou build da aba Uso) → membro do Team Builder no Champions, com o set da lista. */
async function memberOf(member, entryOf, formatId, battleData) {
  const entry = entryOf(member.species) ?? entryOf(member.form);
  if (!entry) return null;
  const set = setFromBuild(member, battleData);
  const points = await pointsOf(member, entry, set.nature, formatId);
  return { ...entry, set: toChampionsSet(set, { ...EMPTY_POINTS, ...points }) };
}

/** Os até 6 membros de um time de torneio, prontos para o Team Builder ou `toStoredTeam`. Quem não está na grade sai. */
export async function championsTeamMembers(team, entryOf, formatId) {
  const battleData = await loadBattleData();
  const members = await Promise.all(team.pokemon.map((member) => memberOf(member, entryOf, formatId, battleData)));
  return members.filter(Boolean);
}
