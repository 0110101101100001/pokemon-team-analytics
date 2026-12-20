import { MOLD_BREAKERS } from '../data/battleModifiers';
import { baseMaxHp, hpRatio, withoutDynamax } from './dynamax';
import { currentHp } from './variablePower';
import { residualEffects } from './residual';

/*
  Em quantos usos do golpe o alvo cai (até 4), com hazards na entrada, o saldo de HP entre os turnos, o fim do Dynamax e
  o Sturdy. Lê o resultado do motor de dano (utils/calcEngine): rolls por acerto, hits e extraRolls.
*/

const MAX_TURNS = 4;

function convolve(a, b) {
  const result = new Map();
  for (const [x, px] of a) {
    for (const [y, py] of b) result.set(x + y, (result.get(x + y) ?? 0) + px * py);
  }
  return result;
}

function rollDistribution(rolls) {
  const distribution = new Map();
  for (const roll of rolls) distribution.set(roll, (distribution.get(roll) ?? 0) + 1 / rolls.length);
  return distribution;
}

/** Saldo perdido do fim do turno `from` + 1 ao fim do turno `to`, com as perdas que têm prazo. */
const drainBetween = ({ perTurn, timed }, from, to) => perTurn * (to - from)
  + timed.reduce((total, { amount, turns }) => total + amount * Math.max(0, Math.min(to, turns) - Math.min(from, turns)), 0);

function capDamage(distribution, cap) {
  const capped = new Map();
  for (const [damage, p] of distribution) capped.set(Math.min(damage, cap), (capped.get(Math.min(damage, cap)) ?? 0) + p);
  return capped;
}

function perUseDistribution({ rolls, hits, extraRolls }) {
  const single = rollDistribution(rolls);
  let distribution = new Map([[0, 1]]);
  for (let i = 0; i < hits; i += 1) distribution = convolve(distribution, single);
  return extraRolls ? convolve(distribution, rollDistribution(extraRolls)) : distribution;
}

const percent = (value) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export const damagePercent = (damage, hp) => percent((damage / hp) * 100);

// Chances que arredondariam para 0% ou 100% sem ser certas ganham um limite em vez do número.
function chanceLabel(chance) {
  if (chance < 0.001) return 'menos de 0,1%';
  if (chance > 0.999) return 'mais de 99,9%';
  return `${percent(chance * 100)}%`;
}

const listNotes = (notes) => (notes.length > 1 ? `${notes.slice(0, -1).join(', ')} e ${notes.at(-1)}` : notes[0]);

/** Sturdy segura o primeiro golpe com 1 HP: só com HP cheio, contra um acerto só e se o golpe não ignora habilidades. */
export const sturdyHolds = (result, defender, attacker, entry = 0) => defender.ability === 'sturdy' && entry === 0
  && currentHp(defender) === defender.stats.hp && result.hits === 1 && !result.extraRolls && !result.breaksAbilities && !MOLD_BREAKERS.has(attacker?.ability);

/**
 * Em quantos usos do golpe o alvo cai, em até 4, contando hazards na entrada e o saldo de HP
 * entre um turno e outro. Devolve { text, turns, chance } com chance de 0 a 1.
 */
export function describeKnockout(result, { attacker, defender, defenderSide, field, resultAt }) {
  if (result.reason) return { text: result.reason, turns: null, chance: 0 };

  const { hp } = result;
  const remaining = currentHp(defender);
  // Hazards só contam na entrada: com HP já perdidos ou a batalha em andamento, o alvo já está em campo.
  const effects = residualEffects(defender, defenderSide, field, attacker);
  const entry = remaining === hp && !defender.entered ? effects.entry : 0;
  const { perTurn } = effects;
  const notes = defender.entered
    ? effects.notes.filter((note) => note !== 'Stealth Rock' && note !== 'Steelsurge' && !note.endsWith('Spikes'))
    : effects.notes;
  const use = perUseDistribution(result);
  const sturdy = sturdyHolds(result, defender, attacker, entry);
  const allNotes = sturdy ? [...notes, 'Sturdy'] : notes;
  const suffix = allNotes.length ? ` (com ${listNotes(allNotes)})` : '';
  // Com Sturdy, o primeiro uso deixa o alvo com pelo menos 1 HP.
  const firstUse = sturdy ? capDamage(use, remaining - 1) : use;

  let total = firstUse;
  // HP de onde a conta parte e o teto deles; quando o Dynamax acaba, os dois passam a ser os normais.
  let start = remaining - entry;
  let cap = hp;
  let since = 0;
  for (let turns = 1; turns <= MAX_TURNS; turns += 1) {
    if (defender.dynamax && turns === defender.dynamax + 1) {
      const normal = baseMaxHp(defender);
      const drained = drainBetween(effects, 0, defender.dynamax);
      const converted = new Map();
      for (const [damage, probability] of total) {
        const left = Math.min(cap, start - drained) - damage;
        const dealt = left <= 0 ? Infinity : normal - withoutDynamax(left, defender.species);
        converted.set(dealt, (converted.get(dealt) ?? 0) + probability);
      }
      total = converted;
      start = normal;
      cap = normal;
      since = defender.dynamax;
    }
    if (turns > 1) {
      // `resultAt` dá o golpe em um turno em que telas, clima ou salas já acabaram (null se nada mudou).
      const changed = resultAt?.(turns);
      let next = use;
      if (changed) next = changed.reason ? new Map([[0, 1]]) : perUseDistribution(changed);
      total = convolve(total, next);
    }
    // HP que ainda falta tirar depois dos hazards e do saldo dos turnos anteriores; a recuperação não passa do HP cheio.
    const needed = Math.min(cap, start - drainBetween(effects, since, turns - 1));
    let chance = 0;
    for (const [damage, probability] of total) if (damage >= needed) chance += probability;
    if (chance > 1e-9) {
      const label = turns === 1 ? 'OHKO' : `${turns}HKO`;
      const text = chance > 1 - 1e-9 ? `${label} garantido` : `${chanceLabel(chance)} de chance de ${label}`;
      return { text: `${text}${suffix}.`, turns, chance: Math.min(chance, 1) };
    }
  }

  const lastUse = resultAt?.(MAX_TURNS + 1) ?? result;
  if (lastUse.reason) return { text: `Não derruba: o golpe deixa de funcionar${suffix}.`, turns: null, chance: 0 };
  const average = (lastUse.min + lastUse.max) / 2;
  const pace = Math.max(average - Math.max(-perTurn, 0), 1);
  // O que resta quando o Dynamax acaba cai pela metade.
  const boosted = defender.dynamax ? defender.dynamax * pace : Infinity;
  const scheduled = effects.timed.reduce((sum, { amount, turns }) => sum + amount * turns, 0);
  const left = remaining - scheduled;
  const toDeal = Math.max(1, left > boosted ? boosted + (left - boosted) / hpRatio(defender.species) : left);
  const estimate = perTurn < 0 && average <= -perTurn ? null : Math.ceil(toDeal / pace);
  return {
    text: estimate ? `Cerca de ${estimate}HKO${suffix}.` : `Não derruba: a recuperação cobre o dano${suffix}.`,
    turns: null,
    chance: 0,
  };
}

/* ---------------------------------------------------------------- velocidade */
