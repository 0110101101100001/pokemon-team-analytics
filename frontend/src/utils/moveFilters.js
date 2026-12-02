// Filtros da aba Movimentos além de tipo e categoria: faixa de poder, geração, alvo e marcas.
// Os alvos e as marcas seguem os dados do Showdown gravados em data/moves.json (scripts/build-moves.mjs).

export const POWER_RANGES = [
  { value: 'none', label: 'Sem poder', test: (power) => power == null },
  { value: 'low', label: 'Poder até 60', test: (power) => power != null && power <= 60 },
  { value: 'mid', label: 'Poder 61–90', test: (power) => power > 60 && power <= 90 },
  { value: 'high', label: 'Poder 91–120', test: (power) => power > 90 && power <= 120 },
  { value: 'max', label: 'Poder 121+', test: (power) => power > 120 },
];

export const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Alvo em batalha dupla: um Pokémon, os dois oponentes, todos ao redor (aliado incluído) ou nenhum Pokémon em particular.
export const TARGET_GROUPS = [
  { value: 'one', label: 'Um alvo', targets: ['normal', 'any', 'adjacentFoe', 'randomNormal', 'adjacentAlly', 'adjacentAllyOrSelf', 'scripted'] },
  { value: 'two', label: 'Dois oponentes', targets: ['allAdjacentFoes'] },
  { value: 'all', label: 'Todos ao redor', targets: ['allAdjacent'] },
  { value: 'field', label: 'Usuário ou campo', targets: ['self', 'allySide', 'foeSide', 'all', 'allies', 'allyTeam'] },
];

// Nome curto do alvo exato, para a coluna da tabela.
export const TARGET_LABELS = {
  normal: 'Um',
  any: 'Um (qualquer)',
  adjacentFoe: 'Um oponente',
  randomNormal: 'Oponente aleatório',
  scripted: 'Quem o atingiu',
  adjacentAlly: 'Aliado',
  adjacentAllyOrSelf: 'Usuário ou aliado',
  allAdjacentFoes: 'Dois oponentes',
  allAdjacent: 'Todos ao redor',
  self: 'Usuário',
  allySide: 'Lado aliado',
  foeSide: 'Lado oponente',
  all: 'Campo',
  allies: 'Equipe',
  allyTeam: 'Equipe',
};

// `priority` não é marca do jogo: vale para golpes com prioridade positiva.
export const MOVE_FLAGS = [
  { value: 'contact', label: 'Contato' },
  { value: 'sound', label: 'Som' },
  { value: 'priority', label: 'Prioridade' },
  { value: 'punch', label: 'Soco' },
  { value: 'bite', label: 'Mordida' },
  { value: 'pulse', label: 'Pulso' },
];

export const MOVE_FLAG_LABELS = Object.fromEntries(MOVE_FLAGS.map(({ value, label }) => [value, label]));

const TARGET_GROUP_OF = new Map(TARGET_GROUPS.flatMap(({ value, targets }) => targets.map((target) => [target, value])));
const POWER_TEST = Object.fromEntries(POWER_RANGES.map(({ value, test }) => [value, test]));

const hasFlag = (move, flag) => (flag === 'priority' ? move.priority > 0 : move.flags.includes(flag));

/**
 * Golpes que passam em todos os filtros. Filtro vazio não restringe; as marcas se somam (o golpe precisa de todas).
 * `move`: { power, generation, target, priority, flags }.
 */
export function matchesMoveFilters(move, { power = '', generation = '', target = '', flags = [] }) {
  if (power && !POWER_TEST[power]?.(move.power)) return false;
  if (generation && move.generation !== Number(generation)) return false;
  if (target && TARGET_GROUP_OF.get(move.target) !== target) return false;
  return flags.every((flag) => hasFlag(move, flag));
}
