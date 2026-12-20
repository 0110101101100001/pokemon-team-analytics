import { effectiveness } from '../data/typeChart';
import { BALL_MOVES, NATURAL_GIFT, PRIORITY_BLOCKERS, SOUND_MOVES, WIND_MOVES } from '../data/battleModifiers';
import { DRIVE_TYPES, MEMORY_TYPES, PLATE_TYPES } from '../data/formItems';
import { hiddenPowerType } from './variablePower';

/*
  Regras de batalha que a calculadora, a simulação de turnos e o adaptador da @smogon/calc (utils/calcEngine)
  compartilham: estágios, item ativo, quem está no chão, o tipo do golpe na batalha (Z, Max, -ate, Tera Blast…), STAB
  e eficácia como a interface mostra, e os motivos em português de um golpe não acertar.
  A conta do dano é da biblioteca; aqui fica o que ela não decide por nós.
  Os modificadores são em 4096 avos: 4096 = ×1; 6144 = ×1,5; 2048 = ×0,5.
*/

const ONE = 4096;

const pokeRound = (value) => (value % 1 > 0.5 ? Math.ceil(value) : Math.floor(value));
const applyMod = (value, mod) => pokeRound((value * mod) / ONE);
const chainMods = (mods) => mods.reduce((total, mod) => Math.round((total * mod) / ONE), ONE);

const boostMultiplier = (stage) => (stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage));
export const applyBoost = (stat, stage) => Math.floor(stat * boostMultiplier(stage));

export const BOOST_STAGES = [6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6];

const ATE_ABILITIES = { aerilate: 'flying', pixilate: 'fairy', refrigerate: 'ice', galvanize: 'electric' };
// Mantêm o próprio tipo com -ate e Normalize; virando Max, a exceção não vale.
const ATE_EXEMPT = new Set(['judgment', 'multi-attack', 'natural-gift', 'revelation-dance', 'techno-blast', 'terrain-pulse', 'weather-ball']);
const NORMALIZE_EXEMPT = new Set([...ATE_EXEMPT, 'hidden-power', 'struggle']);
const ITEM_TYPED_MOVES = { judgment: PLATE_TYPES, 'multi-attack': MEMORY_TYPES, 'techno-blast': DRIVE_TYPES };
const FORM_TYPED_MOVES = {
  'ivy-cudgel': { 'ogerpon-wellspring-mask': 'water', 'ogerpon-hearthflame-mask': 'fire', 'ogerpon-cornerstone-mask': 'rock' },
  'raging-bull': { 'tauros-paldea-combat-breed': 'fighting', 'tauros-paldea-blaze-breed': 'fire', 'tauros-paldea-aqua-breed': 'water' },
  'aura-wheel': { 'morpeko-hangry': 'dark' },
};
// Estes G-Max atravessam Protect com o dano inteiro.
const FULL_THROUGH_PROTECT = new Set(['g-max-one-blow', 'g-max-rapid-flow']);
const THROUGH_MAX_GUARD = new Set([...FULL_THROUGH_PROTECT, 'feint', 'future-sight', 'doom-desire']);
// Derrubam as telas antes de causar o dano.
export const SCREEN_BREAKERS = new Set(['brick-break', 'psychic-fangs', 'raging-bull']);
const IGNORES_ABILITY = new Set(['g-max-drum-solo', 'g-max-fireball', 'g-max-hydrosnipe']);
const TYPE_IMMUNITIES = {
  'earth-eater': 'ground',
  'flash-fire': 'fire',
  'well-baked-body': 'fire',
  'water-absorb': 'water',
  'storm-drain': 'water',
  'dry-skin': 'water',
  'volt-absorb': 'electric',
  'lightning-rod': 'electric',
  'motor-drive': 'electric',
  'sap-sipper': 'grass',
};
// Imunidades a grupos de golpes: [golpes, motivo exibido].
const MOVE_GROUP_IMMUNITIES = {
  soundproof: [SOUND_MOVES, 'Soundproof: o alvo é imune a golpes de som.'],
  bulletproof: [BALL_MOVES, 'Bulletproof: o alvo é imune a bombas e esferas.'],
  'wind-rider': [WIND_MOVES, 'Wind Rider: o alvo é imune a golpes de vento.'],
};
const WEATHER_BALL_TYPES = { sun: 'fire', 'harsh-sun': 'fire', rain: 'water', 'heavy-rain': 'water', sand: 'rock', snow: 'ice' };
const FORECAST_TYPES = { sun: 'fire', 'harsh-sun': 'fire', rain: 'water', 'heavy-rain': 'water', snow: 'ice' };
const ALWAYS_CRIT = new Set(['wicked-blow', 'surging-strikes', 'flower-trick', 'frost-breath', 'storm-throw', 'zippy-zap']);
// Dobram de poder quando o usuário age antes do alvo.
const FIRST_STRIKE_MOVES = new Set(['bolt-beak', 'fishious-rend']);
const TERRAIN_PULSE_TYPES = { electric: 'electric', grassy: 'grass', misty: 'fairy', psychic: 'psychic' };
// Só funcionam no primeiro turno do usuário em campo (`turnsOut` 0).
export const FIRST_TURN_MOVES = new Set(['fake-out', 'first-impression']);
const SUN = new Set(['sun', 'harsh-sun']);
const RAIN = new Set(['rain', 'heavy-rain']);
const STAT_ORDER = ['atk', 'def', 'spa', 'spd', 'spe'];

/** Item em efeito: Magic Room desliga todos; Klutz, o do próprio Pokémon. */
export const activeItem = (side, field) => (field.magicRoom || side.ability === 'klutz' ? '' : side.item);

/** Se o usuário está em Dynamax ao usar o golpe: Choice e Gorilla Tactics param de valer e ele não recua. */
export const isDynamaxed = (move) => move?.powered === 'max' || move?.powered === 'gmax';

/**
 * O que deixa o Pokémon no ar ('flying', 'levitate' ou 'air-balloon'), ou null se está no chão.
 * No ar: imune a Ground, fora dos terrenos e dos Spikes. Gravity derruba todos.
 */
export function airborneBy(side, field) {
  if (field.gravity) return null;
  if (side.types.includes('flying')) return 'flying';
  if (side.ability === 'levitate') return 'levitate';
  return activeItem(side, field) === 'air-balloon' ? 'air-balloon' : null;
}

/** O lado com o tipo que o clima lhe dá: Castform com Forecast. */
export function withWeatherType(side, field) {
  if (side.species !== 'castform' || side.ability !== 'forecast') return side;
  const originalTypes = [FORECAST_TYPES[field.weather] ?? 'normal'];
  return { ...side, originalTypes, types: side.tera && side.tera !== 'stellar' ? side.types : originalTypes };
}

export const isGrounded = (side, field) => !airborneBy(side, field);

/**
 * Atributo ampliado por Protosynthesis (sol) ou Quark Drive (Electric Terrain), ou pela Booster Energy:
 * o maior entre Atk, Def, SpA, SpD e Spe com estágios, desempatando nessa ordem. null quando inativo.
 */
export function paradoxStat(side, field) {
  const booster = activeItem(side, field) === 'booster-energy';
  const active = (side.ability === 'protosynthesis' && (SUN.has(field.weather) || booster))
    || (side.ability === 'quark-drive' && (field.terrain === 'electric' || booster));
  if (!active) return null;
  return STAT_ORDER.reduce((best, key) => (
    applyBoost(side.stats[key], side.boosts[key]) > applyBoost(side.stats[best], side.boosts[best]) ? key : best
  ));
}

/**
 * Todo golpe de dano entra na conta, com poder fixo ou não; o poder variável é resolvido em calculateDamage,
 * que devolve um motivo quando não sabe calculá-lo.
 */
export const isCalculable = (move) => Boolean(move && move.category !== 'status');

function effectiveTypeMultiplier(moveType, defenderTypes, { field, move, attackerAbility, groundHitsFlying }) {
  return defenderTypes.reduce((total, defenseType) => {
    let multiplier = effectiveness(moveType, [defenseType]);
    if (multiplier === 0 && defenseType === 'ghost' && ['normal', 'fighting'].includes(moveType)
      && ['scrappy', 'minds-eye'].includes(attackerAbility)) multiplier = 1;
    if (multiplier === 0 && defenseType === 'flying' && groundHitsFlying) multiplier = 1;
    if (move.slug === 'freeze-dry' && defenseType === 'water') multiplier = 2;
    // Strong Winds tira as fraquezas do tipo Flying.
    if (multiplier > 1 && defenseType === 'flying' && field.weather === 'strong-winds') multiplier = 1;
    return total * multiplier;
  }, 1);
}

/*
  STAB com e sem Terastal:
  - sem Tera: 1,5 nos tipos da espécie (Adaptability: 2); Protean e Libero dão STAB em qualquer golpe;
  - Tera de um tipo que já era seu: 2 (Adaptability: 2,25); Tera de outro tipo: 1,5 nele (Adaptability: 2),
    e os tipos originais continuam com 1,5;
  - Tera Stellar: 2 nos tipos originais e 1,2 nos demais.
*/
function stabOf(attacker, moveType) {
  const protean = !attacker.tera && ['protean', 'libero'].includes(attacker.ability);
  const original = protean || (attacker.originalTypes ?? attacker.types).includes(moveType);
  const adaptability = attacker.ability === 'adaptability';
  const { tera } = attacker;
  if (tera === 'stellar') return { stab: original, stabMod: original ? 8192 : 4915 };
  if (tera === moveType) {
    if (original) return { stab: true, stabMod: adaptability ? 9216 : 8192 };
    return { stab: true, stabMod: adaptability ? 8192 : 6144 };
  }
  if (!original) return { stab: false, stabMod: ONE };
  return { stab: true, stabMod: !tera && adaptability ? 8192 : 6144 };
}

/** Tipo que o próprio golpe assume na batalha, antes das habilidades. */
function ownType(move, attacker, field) {
  if (move.slug === 'tera-blast' && attacker.tera && attacker.tera !== 'stellar') return attacker.tera;
  if (move.slug === 'weather-ball') return WEATHER_BALL_TYPES[field.weather] ?? move.type;
  if (move.slug === 'hidden-power' && attacker.ivs) return hiddenPowerType(attacker.ivs);
  const item = activeItem(attacker, field);
  if (ITEM_TYPED_MOVES[move.slug]) return ITEM_TYPED_MOVES[move.slug][item] ?? move.type;
  if (FORM_TYPED_MOVES[move.slug]) return FORM_TYPED_MOVES[move.slug][attacker.species] ?? move.type;
  if (move.slug === 'revelation-dance') return attacker.types[0] ?? move.type;
  if (move.slug === 'natural-gift' && NATURAL_GIFT[item]) return NATURAL_GIFT[item].type;
  if (move.slug === 'terrain-pulse' && isGrounded(attacker, field)) return TERRAIN_PULSE_TYPES[field.terrain] ?? move.type;
  return move.type;
}

/** Tipo dado por -ate ou Normalize a um golpe que já está com `type`; null se a habilidade não age nele. */
function abilityType(move, type, attacker, toMax = false) {
  if (move.slug === 'tera-blast' && attacker.tera) return null;
  const normalize = attacker.ability === 'normalize';
  if (!toMax && (normalize ? NORMALIZE_EXEMPT : ATE_EXEMPT).has(move.slug)) return null;
  if (normalize) return 'normal';
  return type === 'normal' ? ATE_ABILITIES[attacker.ability] ?? null : null;
}

/**
 * Tipo com que o golpe vira Z ou Max, que decide qual golpe ele vira. No Z só a Weather Ball muda de tipo e as
 * habilidades não agem; no Max (e G-Max) valem o tipo do próprio golpe e as habilidades.
 */
export function poweredType(move, mode, attacker, field) {
  if (mode === 'z') return move.slug === 'weather-ball' ? ownType(move, attacker, field) : move.type;
  const type = ownType(move, attacker, field);
  return abilityType(move, type, attacker, true) ?? type;
}

/** Tipo final do golpe e se ganhou o bônus de troca de tipo (-ate e Normalize, ×1,2). */
function resolveMoveType(move, attacker, field) {
  // Z e Max já vêm com o tipo. O Normalize age de novo sobre o Max, e só por isso ele ganha o bônus; as -ate, não.
  if (move.powered) {
    return { moveType: move.type, typeChanged: move.powered !== 'z' && attacker.ability === 'normalize' };
  }
  const moveType = ownType(move, attacker, field);
  const changedType = abilityType(move, moveType, attacker);
  if (changedType) return { moveType: changedType, typeChanged: true };
  if (attacker.ability === 'liquid-voice' && SOUND_MOVES.has(move.slug)) return { moveType: 'water', typeChanged: false };
  return { moveType, typeChanged: false };
}

/** Tipo para exibir: o que entra na conta; golpes de status mostram o próprio. */
export const battleTypeOf = (move, attacker, field) => (
  attacker && isCalculable(move) ? resolveMoveType(move, attacker, field).moveType : move.type
);

/** Motivo de o golpe não acertar ou não causar dano antes da tabela de tipos; null se acerta. */
function immunityReason({ attacker, move, moveType, defenderAbility, defenderAirborne, defenderSide, field }) {
  if (FIRST_TURN_MOVES.has(move.slug) && attacker.turnsOut > 0) return 'Só funciona no primeiro turno do usuário em campo.';
  // Golpes Z e Max atravessam Protect, com 1/4 do dano (ver os modificadores finais).
  if (defenderSide.maxGuard && !THROUGH_MAX_GUARD.has(move.slug)) return 'O alvo está protegido (Max Guard).';
  if (defenderSide.protect && !move.powered) return 'O alvo está protegido (Protect).';
  if (field.weather === 'harsh-sun' && moveType === 'water') return 'Golpes de Water evaporam no sol extremo.';
  if (field.weather === 'heavy-rain' && moveType === 'fire') return 'Golpes de Fire se apagam na chuva torrencial.';
  if (move.priority > 0) {
    if (field.terrain === 'psychic' && !defenderAirborne) return 'Psychic Terrain bloqueia golpes de prioridade contra alvos no chão.';
    if (PRIORITY_BLOCKERS.has(defenderAbility)) return 'A habilidade do alvo bloqueia golpes de prioridade.';
  }
  if (TYPE_IMMUNITIES[defenderAbility] === moveType) return 'O alvo é imune por causa da habilidade.';
  const groupImmunity = MOVE_GROUP_IMMUNITIES[defenderAbility];
  if (groupImmunity?.[0].has(move.slug)) return groupImmunity[1];
  // Thousand Arrows acerta quem está no ar.
  if (moveType === 'ground' && move.slug !== 'thousand-arrows') {
    if (defenderAirborne === 'levitate') return 'Levitate: o alvo flutua e fica imune a Ground.';
    if (defenderAirborne === 'air-balloon') return 'O Air Balloon deixa o alvo imune a Ground.';
  }
  return null;
}

const failed = (reason, hp) => ({ rolls: [0], extraRolls: null, hits: 1, min: 0, max: 0, typeMultiplier: 0, stab: false, crit: false, hp, reason });

/**
 * Se o usuário age antes do alvo: no turno simulado vem de `targetMoved`; fora dele, pela velocidade
 * (Trick Room inverte; empate não conta, porque é sorteado).
 */
function strikesFirst(attackerSpeed, defenderSpeed, field, targetMoved) {
  if (targetMoved !== undefined) return !targetMoved;
  if (attackerSpeed === defenderSpeed) return false;
  return (attackerSpeed > defenderSpeed) !== Boolean(field.trickRoom);
}

/**
 * Calcula os 16 resultados de um golpe (do menor para o maior) por acerto.
 * Golpes de vários acertos devolvem `hits` > 1: o total de um uso soma um resultado por acerto.
 * Com Parental Bond, `extraRolls` traz os resultados do segundo acerto (×0,25).
 */

export {
  ALWAYS_CRIT, FIRST_STRIKE_MOVES, FULL_THROUGH_PROTECT, IGNORES_ABILITY, applyMod, chainMods, effectiveTypeMultiplier, failed,
  immunityReason, resolveMoveType, stabOf, strikesFirst, RAIN, SUN,
};
