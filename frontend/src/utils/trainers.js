import { createBattleSet } from './stats';
import { createTextMatcher } from './textMatch';

// Treinadores da tabela PokemonTrainers: cada linha é uma batalha (jogo, papel, revanche, time por inicial);
// as linhas do mesmo trainer_slug viram um treinador só, com as batalhas como variantes.

// Região → geração em que estreou, na ordem de lançamento (Hisui vem depois de Galar; Kitakami é DLC de Paldea).
const REGION_GENERATION = {
  Kanto: 1, Johto: 2, Hoenn: 3, Sinnoh: 4, Unova: 5, Kalos: 6, Alola: 7, Galar: 8, Hisui: 8, Paldea: 9, Kitakami: 9,
};
export const REGIONS = Object.keys(REGION_GENERATION);
export const regionGeneration = (region) => REGION_GENERATION[region] ?? null;

/** Regiões presentes nas batalhas: as conhecidas na ordem de lançamento; uma região nova na tabela vai para o fim. */
export function regionsOf(battles) {
  const present = new Set(battles.map((battle) => battle.region));
  return [...REGIONS.filter((region) => present.has(region)), ...[...present].filter((region) => !REGIONS.includes(region)).sort()];
}

// Lançamentos dos jogos principais, em ordem; as versões de um par saem juntas. Um jogo fora da lista vai para o fim.
const RELEASES = [
  ['Red', 'Blue'], ['Yellow'], ['Gold', 'Silver'], ['Crystal'], ['Ruby', 'Sapphire'], ['Emerald'], ['FireRed', 'LeafGreen'],
  ['Diamond', 'Pearl'], ['Platinum'], ['HeartGold', 'SoulSilver'], ['Black', 'White'], ['Black 2', 'White 2'], ['X', 'Y'],
  ['Omega Ruby', 'Alpha Sapphire'], ['Sun', 'Moon'], ['Ultra Sun', 'Ultra Moon'], ["Let's Go, Pikachu!", "Let's Go, Eevee!"],
  ['Sword', 'Shield'], ['Brilliant Diamond', 'Shining Pearl'], ['Legends: Arceus'], ['Scarlet', 'Violet'],
];
const GAME_ORDER = RELEASES.flat();
const gameRank = (game) => (GAME_ORDER.includes(game) ? GAME_ORDER.indexOf(game) : GAME_ORDER.length);
// Sun e Moon contam como o mesmo lançamento: a Mallow (Moon) fica na sua vez entre os capitães, não depois deles.
const releaseRank = (game) => {
  const index = RELEASES.findIndex((games) => games.includes(game));
  return index === -1 ? RELEASES.length : index;
};

// Posição de cada papel (Role) entre os cards da região e entre os papéis do card: o caminho até a Liga, os rivais,
// as equipes vilãs (em ordem de lançamento) e as facções de Hisui. Sem `label`, o nome da tabela aparece como está.
// Um papel novo na tabela vai para o fim (UNKNOWN_ROLE_RANK).
export const ROLES = {
  'Gym Leader': { label: 'Líder de Ginásio', rank: 10 },
  'Trial Captain': { label: 'Capitão de Provação', rank: 20 },
  'Island Kahuna': { label: 'Kahuna', rank: 30 },
  'Champion Cup': { label: 'Copa dos Campeões', rank: 40 },
  'Elite Four': { label: 'Elite 4', rank: 50 },
  Champion: { label: 'Campeão', rank: 60 },
  'Former Champion': { label: 'Ex-campeão', rank: 70 },
  Rival: { label: 'Rival', rank: 80 },
  'Team Rocket': { rank: 100, villain: true },
  'Team Magma': { rank: 101, villain: true },
  'Team Aqua': { rank: 102, villain: true },
  'Team Galactic': { rank: 103, villain: true },
  'Team Plasma': { rank: 104, villain: true },
  'Team Flare': { rank: 105, villain: true },
  'Team Skull': { rank: 106, villain: true },
  'Aether Foundation': { rank: 107, villain: true },
  'Team Rainbow Rocket': { rank: 108, villain: true },
  'Macro Cosmos': { rank: 109, villain: true },
  'Team Star': { rank: 110, villain: true },
  'Diamond Clan': { rank: 200 },
  'Pearl Clan': { rank: 201 },
  'Galaxy Team': { rank: 202 },
  'Ginkgo Guild': { rank: 203 },
  'Miss Fortunes': { rank: 204 },
};
const UNKNOWN_ROLE_RANK = 999;

// Líder de Ginásio que no mesmo jogo também é vilão (Giovanni): logo depois dos líderes comuns, antes do resto.
const VILLAIN_GYM_LEADER_RANK = 15;

// Chefes de equipe e de facção vêm antes dos subordinados do mesmo papel. A Equipe Star fica de fora: os seus
// chefes já seguem a ordem da história (Order 1 a 6, a Penny por último).
const FACTION_LEADERS = new Set([
  'maxie-gen6', 'archie-gen6', 'cyrus', 'ghetsis', 'lysandre', 'guzma', 'lusamine', 'rose', 'adaman', 'irida', 'kamado',
]);

// Variantes de time com ordem própria; as demais (inicial do jogador) seguem a ordem alfabética.
const TEAM_VARIANT_RANK = {
  'First clear': 1, 'Second clear': 2, 'Third clear': 3, 'Fourth clear': 4, 'Subsequent clears': 5,
  'Before The Way Home': 1, 'After The Way Home': 2,
  Spring: 1, Summer: 2, Autumn: 3, Winter: 4,
};
const byTeamVariant = (a, b) =>
  (TEAM_VARIANT_RANK[a ?? ''] ?? 0) - (TEAM_VARIANT_RANK[b ?? ''] ?? 0) || (a ?? '').localeCompare(b ?? '');

// Etapa da batalha na história; a principal não aparece no rótulo. Uma etapa nova na tabela vai para o fim.
const STAGES = {
  'Main Story': { label: null, rank: 0 },
  'Post-Game': { label: 'pós-jogo', rank: 1 },
  Rematch: { label: 'revanche', rank: 2 },
};
const UNKNOWN_STAGE = { label: null, rank: Object.keys(STAGES).length };

const GIMMICKS = {
  'Mega Evolution': 'Mega Evolução',
  'Z-Move': 'Golpe Z',
  'Dynamax / Gigantamax': 'Dynamax / Gigantamax',
  Terastallize: 'Terastal',
};

// Especialidade "Multi-type" vira este valor nos filtros e no card.
export const MIXED_TYPE = 'mixed';

export const roleLabel = (role) => ROLES[role]?.label ?? role;
const roleRank = (role) => ROLES[role]?.rank ?? UNKNOWN_ROLE_RANK;

// trainer_slug já é o nome do arquivo no Showdown (ex.: arven-s).
export const trainerSpriteUrl = (slug) => `https://play.pokemonshowdown.com/sprites/trainers/${slug}.png`;

function toBattle(row) {
  const specialty = row.specialty_type;
  return {
    id: row.card_id,
    generation: row.generation,
    region: row.region,
    games: row.games_label,
    gameList: row.games_json?.length ? row.games_json : row.games_label.split(' / '),
    stage: row.battle_stage ? STAGES[row.battle_stage] ?? UNKNOWN_STAGE : STAGES['Main Story'],
    role: row.role,
    order: row.order,
    location: row.location,
    badge: row.badge_name,
    teamVariant: row.team_variant,
    multiBattle: Boolean(row.multi_battle),
    type: !specialty || specialty === 'Multi-type' ? MIXED_TYPE : specialty.toLowerCase(),
    gimmick: GIMMICKS[row.battle_gimmick] ?? null,
    aceSlug: row.ace_pokemon_slug,
    avgLevel: row.avg_level,
    teamSize: row.team_size ?? row.team_json?.length ?? null,
    // A lista da Liga vem sem team_json (ver services/trainers.js): o time chega ao abrir o treinador.
    team: row.team_json ? toTeam(row.team_json) : null,
  };
}

/** Membros do time a partir do team_json de uma batalha. */
export const toTeam = (teamJson) => (teamJson ?? []).map((member) => ({
  slug: member.slug,
  name: member.pokemon,
  level: member.level,
  moves: member.moves ?? [],
  isAce: Boolean(member.is_ace),
}));

// Jogo a jogo (lançamento); dentro do jogo, etapa e depois a ordem na história, sem olhar o papel:
// a Copa dos Campeões da Marnie vem depois das duas batalhas de rival.
const byBattleOrder = (a, b) =>
  a.generation - b.generation
  || gameRank(a.gameList[0]) - gameRank(b.gameList[0])
  || a.stage.rank - b.stage.rank
  || a.order - b.order
  || byTeamVariant(a.teamVariant, b.teamVariant)
  || a.id.localeCompare(b.id);

const unique = (values) => [...new Set(values)];

// O mesmo confronto com times diferentes conforme o inicial do jogador: games_label, etapa e ordem iguais, menos a
// variante do time. Papel e local também entram: na tabela, as cinco batalhas da Arven dividem a mesma ordem.
export const battleKey = (battle) => [battle.games, battle.stage.rank, battle.role, battle.order, battle.location].join('|');

/** Variantes de time (Rivais), na ordem das batalhas. */
export const teamVariantsOf = (battles) => unique(battles.map((battle) => battle.teamVariant).filter(Boolean));

// Linhas da mesma batalha (jogo, etapa, ordem, papel e local), na ordem em que chegam; os times diferentes viram variantes.
function groupByBattle(battles) {
  const byKey = new Map();
  for (const battle of battles) {
    const key = battleKey(battle);
    byKey.set(key, [...(byKey.get(key) ?? []), battle]);
  }
  return [...byKey.entries()].map(([key, variants]) => ({ key, variants }));
}

// Confrontos da história contra o mesmo treinador, no mesmo papel e jogo, com times diferentes (os Rivais).
const isRepeatedBattle = (battle, battles) => battle.stage === STAGES['Main Story'] && battles.some((other) =>
  other.stage === battle.stage
  && other.role === battle.role
  && other.order !== battle.order
  && other.gameList.some((game) => battle.gameList.includes(game)));

/**
 * Onde o card entra na lista: papel e ordem da primeira batalha. Quem é Líder de Ginásio na história do jogo em que
 * estreia conta como líder, mesmo que a primeira batalha seja outra (Raihan na Copa dos Campeões); se nesse jogo
 * também é vilão, fica logo depois dos líderes comuns (Giovanni: Rocket Hideout e Silph Co. antes do ginásio).
 */
function placementOf(trainer) {
  const [first] = trainer.battles;
  const debut = trainer.battles.filter((battle) => battle.games === first.games && battle.stage === STAGES['Main Story']);
  const gym = debut.find((battle) => battle.role === 'Gym Leader');
  const placed = gym ?? first;
  return {
    generation: placed.generation,
    rank: gym && debut.some((battle) => ROLES[battle.role]?.villain) ? VILLAIN_GYM_LEADER_RANK : roleRank(placed.role),
    follower: FACTION_LEADERS.has(trainer.slug) ? 0 : 1,
    release: releaseRank(placed.gameList[0]),
    order: placed.order,
  };
}

// Entre treinadores: geração, papel, chefe antes de subordinado, lançamento, ordem na história e nome.
const byPlacement = ([a, first], [b, other]) =>
  first.generation - other.generation
  || first.rank - other.rank
  || first.follower - other.follower
  || first.release - other.release
  || first.order - other.order
  || a.name.localeCompare(b.name);

/** Agrupa as linhas por treinador, na ordem em que aparecem nos jogos (geração, papel, posição). */
export function groupTrainers(rows) {
  const bySlug = new Map();
  for (const row of rows) {
    const trainer = bySlug.get(row.trainer_slug) ?? { slug: row.trainer_slug, name: row.trainer_name, battles: [] };
    trainer.battles.push(toBattle(row));
    bySlug.set(row.trainer_slug, trainer);
  }

  return [...bySlug.values()]
    .map((trainer) => {
      const battles = trainer.battles
        .sort(byBattleOrder)
        .map((battle, _, all) => ({ ...battle, sequence: isRepeatedBattle(battle, all) ? battle.order : null }));
      const typed = battles.filter((battle) => battle.type !== MIXED_TYPE);
      return {
        ...trainer,
        battles,
        regions: unique(battles.map((battle) => battle.region)),
        generations: unique(battles.map((battle) => battle.generation)),
        roles: unique(battles.map((battle) => battle.role)).sort((a, b) => roleRank(a) - roleRank(b)),
        battleCount: new Set(battles.map(battleKey)).size,
        type: (typed[0] ?? battles[0]).type,
      };
    })
    .map((trainer) => [trainer, placementOf(trainer)])
    .sort(byPlacement)
    .map(([trainer]) => trainer);
}

/** Jogos individuais das batalhas (games_json: "Black", "White"…), sem repetir, em ordem de lançamento. */
export function gameListOf(battles) {
  const games = new Set(battles.flatMap((battle) => battle.gameList));
  return [...games].sort((a, b) => gameRank(a) - gameRank(b) || a.localeCompare(b));
}

/**
 * Os jogos das batalhas agrupados quando têm exatamente as mesmas batalhas (o mesmo time): [{ games, label }],
 * com label "Red / Blue", em ordem de lançamento. Um chip por grupo na ficha do treinador.
 */
export function gameGroupsOf(battles) {
  const groups = new Map();
  for (const game of gameListOf(battles)) {
    const signature = battles.filter((battle) => battle.gameList.includes(game)).map((battle) => battle.id).sort().join('|');
    if (!groups.has(signature)) groups.set(signature, []);
    groups.get(signature).push(game);
  }
  return [...groups.values()].map((games) => ({ games, label: games.join(' / ') }));
}

/** Jogos individuais presentes nos treinadores, em ordem de lançamento. */
export const gamesOf = (trainers) => gameListOf(trainers.flatMap((trainer) => trainer.battles));

/** Rótulos de jogo das batalhas ("Red / Blue"), em ordem de lançamento: jogos que dividem o time ficam juntos. */
export function gameLabelsOf(battles) {
  const firstGame = new Map(battles.map((battle) => [battle.games, battle.gameList[0]]));
  return [...firstGame.keys()].sort((a, b) => gameRank(firstGame.get(a)) - gameRank(firstGame.get(b)) || a.localeCompare(b));
}

/** Papéis presentes nos treinadores, na ordem do caminho até a Liga; um papel novo na tabela aparece no fim. */
export function rolesOf(trainers) {
  const roles = new Set(trainers.flatMap((trainer) => trainer.roles));
  return [...roles].sort((a, b) => roleRank(a) - roleRank(b) || a.localeCompare(b));
}

export const FILTER_GROUPS = ['region', 'game', 'type', 'role'];

// Valores de cada batalha em um grupo; uma batalha de "Red / Blue" vale para os dois jogos.
const battleValues = {
  region: (battle) => [battle.region],
  game: (battle) => battle.gameList,
  type: (battle) => [battle.type],
  role: (battle) => [battle.role],
};

/**
 * Batalhas do treinador que atendem aos filtros: dentro de um grupo as opções se somam (ou),
 * entre grupos todas precisam valer na mesma batalha (Koga em Kanto é líder, não Elite 4).
 */
export function matchingBattles(trainer, filters) {
  const groups = FILTER_GROUPS.filter((group) => filters[group]?.length);
  if (groups.length === 0) return trainer.battles;
  return trainer.battles.filter((battle) =>
    groups.every((group) => battleValues[group](battle).some((value) => filters[group].includes(value))));
}

/**
 * Com filtros ligados, a ordem vem da batalha que passou neles, não da estreia do treinador: em HeartGold/SoulSilver
 * os líderes de Kanto seguem a ordem dos ginásios desse jogo (Janine no lugar de Koga, Blue no fim). `entries`:
 * [{ trainer, battles }] com as batalhas já filtradas (a primeira é a mais cedo); a lista volta ordenada.
 */
export function sortByMatchedBattle(entries) {
  const keyOf = ({ trainer, battles: [battle] }) => ({
    generation: battle.generation,
    rank: roleRank(battle.role),
    follower: FACTION_LEADERS.has(trainer.slug) ? 0 : 1,
    release: releaseRank(battle.gameList[0]),
    stage: battle.stage.rank,
    order: battle.order,
  });
  return entries
    .map((entry) => [entry, keyOf(entry)])
    .sort(([a, first], [b, other]) =>
      first.generation - other.generation
      || first.rank - other.rank
      || first.follower - other.follower
      || first.release - other.release
      || first.stage - other.stage
      || first.order - other.order
      || a.trainer.name.localeCompare(b.trainer.name))
    .map(([entry]) => entry);
}

/** Filtro de treinador pelo nome (busca de utils/textMatch.js). */
export function createNameMatcher(query) {
  const matches = createTextMatcher(query);
  return (trainer) => matches(trainer.name);
}

const isChallengeMode = (games) => /[–-]\s*Challenge Mode$/.test(games);

// Grupos de batalha da ficha, na ordem em que aparecem. Uma etapa nova na tabela conta como principal.
export const BATTLE_GROUPS = [
  { id: 'principal', title: 'Batalhas principais' },
  { id: 'revanche', title: 'Revanches' },
  { id: 'pos-jogo', title: 'Pós-jogo' },
];
const GROUP_OF_STAGE = new Map([[STAGES.Rematch, 'revanche'], [STAGES['Post-Game'], 'pos-jogo']]);

// Rótulo da batalha pelo grupo: com uma só no grupo, o nome do grupo; com várias, a posição (ordem da história quando
// o confronto se repete, como os rivais; senão, a posição no grupo).
const SINGLE_LABEL = { principal: 'Batalha', revanche: 'Revanche', 'pos-jogo': 'Pós-jogo' };
const numberedLabel = { principal: (n) => `${n}ª batalha`, revanche: (n) => `${n}ª revanche`, 'pos-jogo': (n) => `Pós-jogo ${n}` };
const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Batalhas da ficha do treinador (de um jogo): uma entrada por confronto, com as linhas de times diferentes (inicial do
 * jogador) em `variants`. Cada entrada traz { key, ordem, tipo, grupo, label, local, variants }:
 * - tipo: 'principal' | 'dupla' | 'revanche' | 'pos-jogo' (dupla vale em qualquer grupo);
 * - label: curto e em português ("1ª batalha", "Revanche", "Dupla · pós-jogo"), nunca com o papel;
 * - local: o lugar no original ("Battle Court – After League Card"), mais "Challenge Mode" quando for o caso.
 * A ordem é a dos grupos (principais, revanches, pós-jogo) e, dentro deles, a do treinador.
 */
export function battleEntriesOf(battles) {
  const confrontos = groupByBattle(battles).map(({ key, variants }) => {
    const [first] = variants;
    return { key, variants, first, grupo: GROUP_OF_STAGE.get(first.stage) ?? 'principal', challenge: isChallengeMode(first.games) };
  });
  return BATTLE_GROUPS.flatMap(({ id: grupo }) => {
    const inGroup = confrontos.filter((entry) => entry.grupo === grupo);
    const numbered = inGroup.filter((entry) => !entry.challenge);
    return inGroup.map(({ key, variants, first, challenge }) => {
      const position = numbered.findIndex((entry) => entry.key === key) + 1;
      const ordem = first.sequence ?? position;
      const base = challenge ? 'Challenge Mode' : numbered.length > 1 || first.sequence ? numberedLabel[grupo](ordem) : SINGLE_LABEL[grupo];
      return {
        key,
        ordem,
        grupo,
        tipo: first.multiBattle ? 'dupla' : grupo,
        label: first.multiBattle ? `Dupla · ${lowerFirst(base)}` : base,
        local: [first.location, challenge && 'Challenge Mode'].filter(Boolean).join(' · ') || null,
        variants,
      };
    });
  });
}

/** Posição da batalha no caminho, quando o papel tem uma ("3º ginásio", "2º da Elite 4"). */
export function positionLabel(battle) {
  // Só batalha de ginásio da história tem insígnia; no PWT a ordem é só para ordenar.
  if (battle.role === 'Gym Leader') return battle.badge ? `${battle.order}º ginásio` : null;
  if (battle.role === 'Elite Four') return `${battle.order}º da Elite 4`;
  return null;
}

// Na calculadora a revanche vem antes do pós-jogo.
const PICKER_STAGE_RANK = new Map([[STAGES['Main Story'], 0], [STAGES.Rematch, 1], [STAGES['Post-Game'], 2]]);
const pickerStageRank = (stage) => PICKER_STAGE_RANK.get(stage) ?? PICKER_STAGE_RANK.size;

// No seletor a etapa vem sempre escrita e na frente, onde um select estreito não a corta.
const STAGE_NAMES = new Map([[STAGES['Main Story'], 'História'], [STAGES.Rematch, 'Revanche'], [STAGES['Post-Game'], 'Pós-jogo']]);
export const stageName = (battle) => STAGE_NAMES.get(battle.stage) ?? null;

const groupLabel = (battle, withGame) =>
  [withGame && battle.games, stageName(battle), battle.location, roleLabel(battle.role)].filter(Boolean).join(' · ');

// Rótulos repetidos (Rota 22 na 2ª e na 7ª batalha, os dois torneios do PWT) ganham o time ou a ordem.
// O sufixo só entra quando separa as opções de mesmo rótulo.
function disambiguate(groups, extra) {
  const suffixesByLabel = new Map();
  for (const group of groups) {
    suffixesByLabel.set(group.label, [...(suffixesByLabel.get(group.label) ?? []), extra(group)]);
  }
  return groups.map((group) => {
    const suffixes = suffixesByLabel.get(group.label);
    const suffix = extra(group);
    return suffix && new Set(suffixes).size > 1 ? { ...group, label: `${group.label} · ${suffix}` } : group;
  });
}

/**
 * Batalhas do treinador para a calculadora: um grupo por jogo, etapa, ordem, papel e local, com as linhas
 * de times diferentes (inicial do jogador) como variantes. Ordem: geração, etapa (história → revanche → pós-jogo), ordem.
 * Com `game` (um games_label), só as batalhas desse jogo, e o rótulo deixa de repetir o jogo.
 */
export function battleGroupsOf(trainer, game = null) {
  const groups = groupByBattle(game ? trainer.battles.filter((battle) => battle.games === game) : trainer.battles)
    .map((group) => ({ ...group, label: groupLabel(group.variants[0], !game) }))
    .sort(({ variants: [a] }, { variants: [b] }) =>
      a.generation - b.generation
      || pickerStageRank(a.stage) - pickerStageRank(b.stage)
      || a.order - b.order
      || gameRank(a.gameList[0]) - gameRank(b.gameList[0])
      || roleRank(a.role) - roleRank(b.role));

  return disambiguate(groups, ({ variants }) => (variants.length === 1 && variants[0].teamVariant) || `${variants[0].order}ª batalha`);
}

/** O grupo só oferece variantes quando tem pelo menos dois times diferentes. */
export const hasTeamVariants = (group) => teamVariantsOf(group.variants).length > 1;

/**
 * Entrada da Pokédex de um Pokémon do time. A tabela usa o nome da espécie, e algumas só existem com a forma
 * ("aegislash" → "aegislash-shield"); a primeira forma no índice é a padrão.
 */
export function resolveTrainerPokemon(entryByName, slug) {
  const exact = entryByName.get(slug);
  if (exact) return exact;
  for (const [name, entry] of entryByName) {
    if (name.startsWith(`${slug}-`)) return entry;
  }
  return null;
}

/** "Will-O-Wisp" → "will-o-wisp"; "King's Shield" → "kings-shield". */
export const moveSlug = (name) => name.toLowerCase().replace(/['’.,]/g, '').trim().replace(/\s+/g, '-');

/**
 * Set de batalha de um Pokémon do treinador: o nível e os golpes do jogo; o resto fica no padrão do Team Builder.
 * `summaryOf(slug)` devolve o golpe no formato da calculadora, ou null se não existir.
 */
export function trainerMemberSet(member, summaryOf) {
  const set = createBattleSet();
  return {
    ...set,
    level: member.level,
    moves: set.moves.map((_, index) => (member.moves[index] ? summaryOf(moveSlug(member.moves[index])) : null)),
  };
}

// Colunas com valores fixos que o front precisa conhecer para posicionar o card; nulo vale como o padrão.
const KNOWN_VALUES = {
  region: (value) => Object.hasOwn(REGION_GENERATION, value),
  role: (value) => Object.hasOwn(ROLES, value),
  battle_stage: (value) => value == null || Object.hasOwn(STAGES, value),
  battle_gimmick: (value) => value == null || value === 'None' || Object.hasOwn(GIMMICKS, value),
};

/**
 * Valores da tabela PokemonTrainers que o front não conhece, por coluna ({} quando está tudo mapeado).
 * Uma região, papel ou jogo novo não quebra a tela, mas vai para o fim da lista ou some do filtro.
 */
export function unknownTrainerValues(rows) {
  const unknown = {};
  const note = (column, value) => (unknown[column] ??= new Set()).add(value);
  for (const row of rows) {
    for (const [column, isKnown] of Object.entries(KNOWN_VALUES)) {
      if (!isKnown(row[column])) note(column, row[column]);
    }
    for (const game of toBattle(row).gameList) {
      if (!GAME_ORDER.includes(game)) note('games_json', game);
    }
  }
  return Object.fromEntries(Object.entries(unknown).map(([column, values]) => [column, [...values].sort()]));
}
