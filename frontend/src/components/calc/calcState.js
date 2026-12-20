import { createBattleSet } from '../../utils/stats';
import { withMaxPower } from '../../utils/movePower';
import { effectiveMode } from '../../utils/dynamax';
import { poweredType } from '../../utils/battleRules';
import { poweredMove } from '../../utils/poweredMoves';

export const MOVE_SLOTS = 4;
export const MAX_RESERVES = 5;
let lastUid = 0;
// O que um golpe de status vira em Dynamax.
const MAX_GUARD = { slug: 'max-guard', name: 'Max Guard', type: 'normal', damageClass: 'status', power: null, priority: 4 };

/**
 * Acertos que entram na conta: o número fixo do golpe (Double Kick 2) ou, nos de 2 a 5, 3
 * (a média do jogo); golpes de um acerto só, 1.
 */
export function defaultHits(move) {
  if (!move?.maxHits) return 1;
  if (move.minHits === move.maxHits) return move.maxHits;
  return Math.min(Math.max(3, move.minHits), move.maxHits);
}

/** Golpe em um dos quatro espaços, com o crítico, os acertos e o modo ('' normal, 'z', 'max' ou 'gmax') escolhidos. */
export const createMoveSlot = (move = null) => ({ move, hits: defaultHits(move), crit: false, mode: '' });

export const createSide = () => ({
  // Identidade do Pokémon no time: as trocas mudam a posição, não o uid.
  uid: (lastUid += 1),
  // Os outros Pokémon do lado, cada um como um lado sem reservas.
  bench: [],
  // De qual time veio e em qual posição ('' = escolhido à mão).
  teamKey: '',
  teamIndex: null,
  // Se já está em campo desde que a batalha começou (os hazards de entrada já foram pagos).
  entered: false,
  // Intrepid Sword e Dauntless Shield só agem uma vez por batalha.
  boostUsed: false,
  pokemon: null,
  // Mega ou Primal escolhida ("charizard-mega-x"); '' = a forma normal.
  form: '',
  // Tipo Tera escolhido ('' = nenhum; 'stellar' = Tera Stellar). Só vale em batalha quando `tera` está ligado.
  teraType: '',
  // Tipo Tera ativo: o Pokémon terastalizou ('' = não). Liga e desliga pelo botão "Terastalizar".
  tera: '',
  set: createBattleSet(),
  // Distribuição padrão da conta ('offense' | 'bulk') à espera dos atributos base para virar EVs e natureza.
  pendingSpread: null,
  // '' = a primeira habilidade da espécie, assim que os dados chegarem.
  ability: '',
  item: '',
  status: '',
  // HP atual (null = cheio), turnos de veneno forte e o último golpe recebido ({ damage, category }), que a
  // barra de HP e o botão de passar o turno atualizam.
  currentHp: null,
  toxicTurns: 0,
  // Turnos de sono que faltam (null = 2, a média) e o Bide em curso ({ turns, stored }).
  sleepTurns: null,
  bide: null,
  lastHit: null,
  // Dynamax (utils/dynamax) e o que os G-Max deixam no Pokémon (utils/moveEffects).
  dynamax: 0,
  dynamaxSpent: false,
  volatiles: {},
  // Turnos em campo: Fake Out e First Impression só funcionam com 0.
  turnsOut: 0,
  boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  moves: Array.from({ length: MOVE_SLOTS }, () => createMoveSlot()),
});

/**
 * Lado montado a partir de um Pokémon do Team Builder: traz o set, o item, a habilidade, o tipo Tera e os golpes.
 * O tipo Tera vem escolhido, mas o Pokémon entra sem terastalizar: quem liga é o botão "Terastalizar".
 */
export function sideFromPokemon(pokemon, set = null, { level = null, spread = 'none' } = {}) {
  const side = createSide();
  // Sem set (escolhido à mão), entra com o nível e a distribuição padrão da conta (Configurações → Preferências).
  if (!set) {
    return { ...side, pokemon, set: level ? { ...side.set, level } : side.set, pendingSpread: spread === 'none' ? null : spread };
  }
  return {
    ...side,
    pokemon,
    set,
    item: set.item ?? '',
    ability: set.ability ?? '',
    teraType: set.teraType ?? '',
    moves: side.moves.map((slot, index) => createMoveSlot(withMaxPower(set.moves?.[index] ?? null))),
  };
}

/** Lado com o time inteiro: `index` em campo, os outros nas reservas, na ordem do time. */
export function sideFromTeam({ key, index, members }) {
  const built = members.slice(0, MAX_RESERVES + 1).map(({ pokemon, set }, at) => (
    { ...sideFromPokemon(pokemon, set), teamKey: key, teamIndex: at }
  ));
  return { ...built[index], bench: built.filter((_, at) => at !== index) };
}

/** Põe a reserva `uid` em campo, sem efeitos; quem sai fica na vaga dela. */
export function swapIn(side, uid) {
  const incoming = side.bench.find((member) => member.uid === uid);
  if (!incoming) return side;
  const { bench, ...leaving } = side;
  return { ...incoming, bench: bench.map((member) => (member.uid === uid ? { ...leaving, bench: [] } : member)) };
}

export const createSideConditions = () => ({
  stealthRock: false,
  spikes: 0,
  reflect: false,
  lightScreen: false,
  auroraVeil: false,
  tailwind: false,
  protect: false,
  leechSeed: false,
  steelsurge: false,
  toxicSpikes: 0,
  stickyWeb: false,
  gmaxDamage: null,
  // Duplas: efeitos do aliado deste lado. Follow Me e Rage Powder só ficam marcados, sem mudar a conta.
  helpingHand: false,
  friendGuard: false,
  battery: false,
  powerSpot: false,
  flowerGift: false,
  followMe: false,
  // Turnos que faltam de cada efeito com prazo (utils/durations).
  timers: {},
});

export const createField = () => ({
  // 'singles' | 'doubles'; 'smogon' | 'champions' (as mecânicas do Pokémon Champions no motor de dano).
  gameType: 'singles',
  ruleset: 'smogon',
  // Em duplas, se o golpe que acerta os dois alvos (Heat Wave, Earthquake…) pega os dois: aí perde 25%.
  spread: true,
  // Habilidades "of Ruin" de um aliado em duplas.
  ruin: { sword: false, beads: false, tablets: false, vessel: false },
  weather: '',
  terrain: '',
  magicRoom: false,
  wonderRoom: false,
  gravity: false,
  trickRoom: false,
  timers: {},
  sides: [createSideConditions(), createSideConditions()],
});

/**
 * O golpe como a fórmula espera, com o crítico e os acertos escolhidos no espaço; como Z, Max ou G-Max, se escolhido.
 * `gmaxMove` é o G-Max do Pokémon (gmaxMoveOf), ou null se ele não tem forma Gigantamax.
 * `battle` ({ attacker, field }) decide o tipo do Z ou Max; sem ela, fica o tipo do golpe.
 */
export function resolveSlot(slot, gmaxMove = null, battle = null) {
  if (!slot.move) return null;
  const attacker = battle?.attacker;
  if (attacker?.dynamax && slot.move.damageClass === 'status') return { ...MAX_GUARD, category: 'status', hits: 1, crit: false };
  const mode = effectiveMode(slot.mode, attacker);
  const type = mode && attacker ? poweredType(slot.move, mode, attacker, battle.field) : slot.move.type;
  const move = poweredMove(slot.move, mode, gmaxMove, type);
  return { ...move, category: move.damageClass, hits: move.powered ? 1 : slot.hits, crit: slot.crit, outcome: slot.outcome };
}
