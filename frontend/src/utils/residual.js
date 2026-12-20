import { effectiveness } from '../data/typeChart';
import { turnsLeft } from './durations';
import { baseMaxHp, hpRatio } from './dynamax';
import { RAIN, SUN, activeItem, applyBoost, isGrounded, withWeatherType } from './battleRules';

/* Dano de confusão e o que muda o HP fora dos golpes: hazards na entrada e o saldo de cada fim de turno. */

export function confusionDamage(side) {
  const attack = applyBoost(side.stats.atk, side.boosts.atk);
  const defense = applyBoost(side.stats.def, side.boosts.def);
  const base = Math.floor(Math.floor((Math.floor((2 * side.level) / 5 + 2) * 40 * attack) / defense) / 50) + 2;
  // O fator aleatório vai de 85% a 100%.
  return Math.max(1, Math.floor(base * 0.925));
}

/* ---------------------------------------------------------------- nocaute */

// Dano por turno dos G-Max: [nome, tipo imune].
const GMAX_DAMAGE = {
  'g-max-wildfire': ['G-Max Wildfire', 'fire'],
  'g-max-vine-lash': ['G-Max Vine Lash', 'grass'],
  'g-max-cannonade': ['G-Max Cannonade', 'water'],
  'g-max-volcalith': ['G-Max Volcalith', 'rock'],
};

const TRAP_NAMES = {
  'g-max-centiferno': 'G-Max Centiferno', 'g-max-sandblast': 'G-Max Sandblast',
  bind: 'Bind', wrap: 'Wrap', clamp: 'Clamp', 'fire-spin': 'Fire Spin', whirlpool: 'Whirlpool', 'sand-tomb': 'Sand Tomb',
  'magma-storm': 'Magma Storm', infestation: 'Infestation', 'snap-trap': 'Snap Trap', 'thunder-cage': 'Thunder Cage',
};

const isPoisoned = (side) => side.status === 'poison' || side.status === 'toxic';

const SPIKES_FRACTION = [0, 1 / 8, 1 / 6, 1 / 4];
const SAND_IMMUNE_TYPES = ['rock', 'ground', 'steel'];
const SAND_IMMUNE_ABILITIES = new Set(['sand-veil', 'sand-rush', 'sand-force', 'overcoat', 'magic-guard']);

/**
 * Hazards na entrada e o saldo de HP por turno (perdas menos recuperação), com o nome de cada efeito.
 * `attacker` entra pelas habilidades que ferem o oponente a cada turno (Bad Dreams).
 */
export function residualEffects(side, defenderSide, field, attacker) {
  const defender = withWeatherType(side, field);
  const hp = baseMaxHp(defender);
  const item = activeItem(defender, field);
  const { ability } = defender;
  const magicGuard = ability === 'magic-guard';
  const grounded = isGrounded(defender, field);
  const asleep = defender.status === 'sleep' || ability === 'comatose';
  const notes = [];
  // `timed`: perdas com prazo, { amount, turns }, que não entram em perTurn.
  const timed = [];
  let entry = 0;
  let perTurn = 0;
  // `ticks`: quantas vezes ainda acontece, para o que tem prazo.
  const change = (amount, note, ticks = null) => {
    if (ticks === 0) return;
    if (ticks) timed.push({ amount, turns: ticks });
    else perTurn += amount;
    notes.push(note);
  };
  const lose = (fraction, note, ticks) => change(Math.floor(hp * fraction), note, ticks);
  const heal = (fraction, note, ticks) => change(-Math.floor(hp * fraction), note, ticks);
  // O clima acaba antes de agir no último turno; o terreno, depois.
  const weatherLeft = turnsLeft(field, 'weather');
  const weatherTicks = weatherLeft ? weatherLeft - 1 : null;
  const terrainTicks = turnsLeft(field, 'terrain') || null;

  if (!magicGuard && item !== 'heavy-duty-boots') {
    if (defenderSide.stealthRock) {
      entry += Math.floor((hp * effectiveness('rock', defender.types)) / 8);
      notes.push('Stealth Rock');
    }
    if (defenderSide.steelsurge) {
      entry += Math.floor((hp * effectiveness('steel', defender.types)) / 8);
      notes.push('Steelsurge');
    }
    if (defenderSide.spikes > 0 && grounded) {
      entry += Math.floor(hp * SPIKES_FRACTION[defenderSide.spikes]);
      notes.push(`${defenderSide.spikes}× Spikes`);
    }
  }

  if (!magicGuard) {
    const lasting = defenderSide.gmaxDamage;
    if (lasting && !defender.types.includes(GMAX_DAMAGE[lasting.slug][1])) {
      timed.push({ amount: Math.floor(hp / 6), turns: lasting.turns });
      notes.push(GMAX_DAMAGE[lasting.slug][0]);
    }
    const trap = defender.volatiles?.trap;
    if (trap) {
      timed.push({ amount: Math.floor(hp / 8), turns: trap.turns });
      notes.push(TRAP_NAMES[trap.slug]);
    }
    if (defenderSide.leechSeed && !defender.types.includes('grass')) lose(1 / 8, 'Leech Seed');
    if (field.weather === 'sand' && !defender.types.some((type) => SAND_IMMUNE_TYPES.includes(type))
      && !SAND_IMMUNE_ABILITIES.has(ability) && item !== 'safety-goggles') lose(1 / 16, 'areia', weatherTicks);
    if (defender.status === 'burn') lose(ability === 'heatproof' ? 1 / 32 : 1 / 16, 'queimadura');
    if (defender.status === 'poison' && ability !== 'poison-heal') lose(1 / 8, 'veneno');
    // Veneno forte: 1/16 no primeiro turno, 2/16 no segundo… até 15/16.
    if (defender.status === 'toxic' && ability !== 'poison-heal') lose(Math.min(15, (defender.toxicTurns ?? 0) + 1) / 16, 'veneno forte');
    if (asleep && attacker?.ability === 'bad-dreams') lose(1 / 8, 'Bad Dreams');
    if (SUN.has(field.weather) && ability === 'dry-skin') lose(1 / 8, 'Dry Skin no sol', weatherTicks);
    if (SUN.has(field.weather) && ability === 'solar-power') lose(1 / 8, 'Solar Power', weatherTicks);
  }

  if (isPoisoned(defender) && ability === 'poison-heal') heal(1 / 8, 'Poison Heal');
  if (RAIN.has(field.weather) && ability === 'dry-skin') heal(1 / 8, 'Dry Skin na chuva', weatherTicks);
  if (RAIN.has(field.weather) && ability === 'rain-dish') heal(1 / 16, 'Rain Dish', weatherTicks);
  if (field.weather === 'snow' && ability === 'ice-body') heal(1 / 16, 'Ice Body', weatherTicks);
  if (item === 'leftovers' || (item === 'black-sludge' && defender.types.includes('poison'))) {
    heal(1 / 16, item === 'leftovers' ? 'Leftovers' : 'Black Sludge');
  } else if (item === 'black-sludge' && !magicGuard) {
    lose(1 / 8, 'Black Sludge');
  }
  if (field.terrain === 'grassy' && grounded) heal(1 / 16, 'Grassy Terrain', terrainTicks);
  // A entrada vem antes do Dynamax, então dobra junto com o HP.
  return { entry: defender.dynamax ? entry * hpRatio(defender.species) : entry, perTurn, timed, notes };
}
