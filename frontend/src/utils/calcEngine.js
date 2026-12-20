import { ALWAYS_CRIT, FIRST_STRIKE_MOVES, FULL_THROUGH_PROTECT, IGNORES_ABILITY, activeItem, airborneBy, effectiveTypeMultiplier, failed, immunityReason, resolveMoveType, stabOf, strikesFirst, withWeatherType } from './battleRules';
import { calcSpeed } from './speed';
import { MOLD_BREAKERS, UNBREAKABLE_ABILITIES } from '../data/battleModifiers';
import { abilityName, itemName, moveName, natureName, speciesName, typeName } from './showdownNames';
import { engineStatPoints } from './champions/statPoints';
import { currentHp, fixedDamage, variablePower } from './variablePower';

/*
  Cálculo de dano pela @smogon/calc (o motor da calculadora do Showdown), com a mesma entrada e a mesma saída do motor
  antigo (a fórmula própria que ficava em utils/damage), para a interface e a simulação de turnos não perceberem a troca.

  A biblioteca (~120 KB em gzip) é carregada com import() só por quem calcula: a rota da calculadora e o teste do meta do
  Esboço chamam loadCalcEngine() e esperam antes da primeira conta. Depois disso, calculateDamage é síncrona.

  Fica no adaptador o que a biblioteca não conhece:
  - os motivos em pt-BR de um golpe não acertar (Protect, Max Guard, imunidades, Fake Out fora do primeiro turno);
  - o dano fixo que depende do último golpe recebido (Counter, Mirror Coat, Metal Burst, Bide) e os OHKO;
  - a nota do poder variável ("velocidade 200 contra 150") e o poder dos golpes sem poder fixo que ela não calcula;
  - a ordem de ação já decidida no turno simulado (Bolt Beak e Fishious Rend);
  - o tipo exibido, o STAB e a eficácia, pelas mesmas regras do resto da calculadora.
  Os atributos entram prontos (os da calculadora, com natureza, EVs ou pontos do Champions já aplicados).

  `field.gameType` ('singles' | 'doubles') e `field.ruleset` ('champions' usa as mecânicas do Champions, a geração 0 da
  biblioteca; o resto usa a geração 9).
*/

let engine = null;
let loading = null;

/** Carrega a biblioteca uma vez; as chamadas seguintes devolvem a mesma promessa. */
export function loadCalcEngine() {
  if (engine) return Promise.resolve(engine);
  loading ??= import('@smogon/calc').then((module) => {
    engine = module;
    return module;
  });
  return loading;
}

/** Se a biblioteca já carregou e calculateDamage pode ser chamada. */
export const calcEngineReady = () => engine !== null;

const NO_SIDE_CONDITIONS = { tailwind: false };
// Arredondamento dos jogos: metade para baixo.
const pokeRound = (value) => (value % 1 > 0.5 ? Math.ceil(value) : Math.floor(value));
const STATUS = { burn: 'brn', poison: 'psn', toxic: 'tox', paralysis: 'par', sleep: 'slp', freeze: 'frz' };
const WEATHER = {
  sun: 'Sun', rain: 'Rain', sand: 'Sand', snow: 'Snow', hail: 'Hail',
  'harsh-sun': 'Harsh Sunshine', 'heavy-rain': 'Heavy Rain', 'strong-winds': 'Strong Winds',
};
const TERRAIN = { electric: 'Electric', grassy: 'Grassy', psychic: 'Psychic', misty: 'Misty' };
// Espécie de reserva para um Pokémon que a geração não tem: tipos, atributos e habilidade entram por cima.
const FALLBACK_SPECIES = 'Mew';

/**
 * Geração da biblioteca: 0 (mecânicas do Champions) no modo Champions, se os dois Pokémon existem nele; senão a 9.
 * Um Pokémon fora do Champions faria a biblioteca cair em uma espécie de reserva e perder a habilidade e o item.
 */
function generationOf(field, attacker, defender) {
  if (field.ruleset === 'champions') {
    const champions = engine.Generations.get(0);
    if ([attacker, defender].every((side) => speciesName(champions, side.form || side.species))) return champions;
  }
  return engine.Generations.get(9);
}

/** Tipos com a primeira letra maiúscula, como a biblioteca espera. */
const typesOf = (types) => types.map(typeName).filter(Boolean);

/** O lado da calculadora como um Pokemon da biblioteca, com os atributos já calculados. */
function toPokemon(gen, side, { ability, spe, maxMove = false, zItem = null }) {
  const { Pokemon } = engine;
  const options = {
    level: side.level,
    // No Champions, os pontos de atributo vão no campo de EVs (ver champions/statPoints); só mudam o texto da conta.
    ...(gen.num === 0 && engineStatPoints(side.statPoints) && { evs: engineStatPoints(side.statPoints) }),
    ...(side.nature && natureName(gen, side.nature) && { nature: natureName(gen, side.nature) }),
    // Sem habilidade (ou anulada por Neutralizing Gas), nenhuma: sem isso a biblioteca usaria a padrão da espécie.
    ability: abilityName(gen, ability) ?? 'No Ability',
    item: zItem ?? itemName(gen, side.item) ?? undefined,
    status: STATUS[side.status] ?? '',
    boosts: { ...side.boosts },
    toxicCounter: side.toxicTurns ?? 0,
    // Golpe Max só existe em Dynamax, mesmo sem o botão ligado (como no motor antigo).
    isDynamaxed: Boolean(side.dynamax) || maxMove,
    teraType: side.tera ? typeName(side.tera) : undefined,
    overrides: { types: typesOf(side.originalTypes ?? side.types) },
  };
  // Com Dynamax, `stats.hp` já vem dobrado; a biblioteca dobra o HP base sozinha.
  const baseHp = side.baseHp ?? side.stats.hp;
  const stats = { ...side.stats, hp: baseHp, spe: spe ?? side.stats.spe };
  const patch = { rawStats: stats, stats, originalCurHP: Math.round(currentHp(side) / (side.stats.hp / baseHp)) };
  // O peso da calculadora (formas, Autotomize…) vale para Low Kick, Grass Knot, Heavy Slam e Heat Crash.
  if (side.weight) patch.weightkg = side.weight;
  const name = speciesName(gen, side.form || side.species) ?? FALLBACK_SPECIES;
  const b = options.boosts;
  const key = [
    gen.num, name, options.level, options.ability, options.item, options.status, options.toxicCounter, options.isDynamaxed,
    options.teraType, options.nature, options.overrides.types.join('/'), options.evs && Object.values(options.evs).join('/'),
    b.atk, b.def, b.spa, b.spd, b.spe, b.accuracy, b.evasion,
    stats.hp, stats.atk, stats.def, stats.spa, stats.spd, stats.spe, patch.originalCurHP, patch.weightkg,
  ].join('|');
  return cached(pokemonCache, key, () => {
    let pokemon;
    try {
      pokemon = new Pokemon(gen, name, options);
    } catch {
      pokemon = new Pokemon(gen, FALLBACK_SPECIES, options);
    }
    return withStats(pokemon, patch);
  });
}

// Pokémon já montados, pela entrada: o teste do meta do Esboço repete os mesmos Pokémon milhares de vezes, e
// calculate() copia o que recebe, então reaproveitar os objetos é seguro.
const CACHE_LIMIT = 4000;
const pokemonCache = new Map();
function cached(cache, key, build) {
  let value = cache.get(key);
  if (!value) {
    if (cache.size >= CACHE_LIMIT) cache.clear();
    value = build();
    cache.set(key, value);
  }
  return value;
}

/**
 * Fixa no Pokemon os atributos, o HP atual e o peso da calculadora. O calculate() da biblioteca clona os Pokémon e o
 * clone recalcula tudo a partir da espécie, de EVs e de IVs: o clone precisa herdar o que foi fixado.
 */
function withStats(pokemon, patch) {
  Object.assign(pokemon, patch, { rawStats: { ...patch.rawStats }, stats: { ...patch.stats } });
  pokemon.clone = cheapClone;
  return pokemon;
}

/**
 * Cópia do Pokemon com os mesmos campos, no lugar do clone() da biblioteca, que monta tudo de novo pela espécie
 * (metade do tempo de uma conta) e perderia o que foi fixado. Os objetos que a conta pode mudar são copiados.
 */
function returnSelf() {
  return this;
}

function cheapClone() {
  return Object.assign(Object.create(Object.getPrototypeOf(this)), this, {
    ivs: { ...this.ivs }, evs: { ...this.evs }, boosts: { ...this.boosts }, rawStats: { ...this.rawStats }, stats: { ...this.stats },
    moves: [...this.moves],
  });
}

// Cristal Z de cada tipo. A biblioteca só aplica o 1/4 de um golpe Z contra Protect se o atacante segura um cristal
// (mechanics/gen789.js, "move.isZ && attacker.item.includes(' Z')"); a calculadora deixa usar Z sem escolher o item.
// Regra: Bulbapedia, "Z-Move" (Z-Moves atravessam Protect com 1/4 do dano).
const Z_CRYSTALS = {
  normal: 'Normalium Z', fire: 'Firium Z', water: 'Waterium Z', electric: 'Electrium Z', grass: 'Grassium Z', ice: 'Icium Z',
  fighting: 'Fightinium Z', poison: 'Poisonium Z', ground: 'Groundium Z', flying: 'Flyinium Z', psychic: 'Psychium Z',
  bug: 'Buginium Z', rock: 'Rockium Z', ghost: 'Ghostium Z', dragon: 'Dragonium Z', dark: 'Darkinium Z', steel: 'Steelium Z',
  fairy: 'Fairium Z',
};

function toSide(conditions, doubles) {
  const ally = (key) => doubles && Boolean(conditions[key]);
  return {
    isReflect: Boolean(conditions.reflect),
    isLightScreen: Boolean(conditions.lightScreen),
    isAuroraVeil: Boolean(conditions.auroraVeil),
    isProtected: Boolean(conditions.protect),
    isTailwind: Boolean(conditions.tailwind),
    // Efeitos de um aliado: só em duplas.
    isHelpingHand: ally('helpingHand'),
    isFriendGuard: ally('friendGuard'),
    isBattery: ally('battery'),
    isPowerSpot: ally('powerSpot'),
    isFlowerGift: ally('flowerGift'),
  };
}

function toField(field, attackerSide, defenderSide, { throughProtect }) {
  const doubles = field.gameType === 'doubles';
  const ruin = doubles ? field.ruin ?? {} : {};
  return new engine.Field({
    gameType: doubles ? 'Doubles' : 'Singles',
    weather: WEATHER[field.weather],
    terrain: TERRAIN[field.terrain],
    isMagicRoom: Boolean(field.magicRoom),
    isWonderRoom: Boolean(field.wonderRoom),
    isGravity: Boolean(field.gravity),
    // Habilidades "of Ruin" de um aliado em duplas; as dos dois Pokémon da conta a biblioteca já lê.
    isSwordOfRuin: Boolean(ruin.sword),
    isBeadsOfRuin: Boolean(ruin.beads),
    isTabletsOfRuin: Boolean(ruin.tablets),
    isVesselOfRuin: Boolean(ruin.vessel),
    attackerSide: toSide(attackerSide, doubles),
    defenderSide: toSide({ ...defenderSide, protect: defenderSide.protect && !throughProtect }, doubles),
  });
}

/** O golpe como Move da biblioteca: Z e Max pelo golpe original, com o poder e o tipo que a calculadora já decidiu. */
function toMove(gen, move, moveType, { crit, power, spread, normalizeMax = false }) {
  const { Move } = engine;
  const original = move.powered ? move.powerUp?.move ?? move : move;
  const overrides = {};
  if (move.powered) Object.assign(overrides, { basePower: move.power, type: typeName(move.type) });
  // Normalize vale também no golpe Max (Max Strike), mas a biblioteca não dá o ×1,2 a golpes Max
  // (mechanics/gen789.js, "!move.isMax && hasAteAbilityTypeChange"). No simulador do Showdown, a segunda passada de
  // ModifyType marca o Max Strike com typeChangerBoosted e onBasePower aplica 4915/4096 (data/abilities.ts, normalize;
  // sim/battle-actions.ts, useMoveInner). Sem outro modificador de poder, dá o mesmo que multiplicar o poder aqui.
  // Com useMax a biblioteca recalcula o poder do golpe original, por isso o Max Strike entra direto pelo nome.
  if (normalizeMax) {
    return new Move(gen, 'Max Strike', {
      isCrit: crit,
      hits: 1,
      overrides: { basePower: pokeRound((move.power * 4915) / 4096), category: move.category === 'special' ? 'Special' : 'Physical' },
    });
  }
  else if (power != null) overrides.basePower = power;
  // "Acerta os dois" desligado em duplas: o golpe vira de alvo único e perde a redução de 25%.
  if (spread === false) overrides.target = 'normal';
  const options = {
    isCrit: crit,
    hits: 1,
    useZ: move.powered === 'z',
    useMax: move.powered === 'max' || move.powered === 'gmax',
    overrides,
  };
  const name = moveName(gen, original.slug, moveType);
  if (name) {
    // Poder mudado pela simulação (Pursuit em quem troca) entra por cima do poder dos dados da biblioteca.
    if (move.powerChanged && power == null) overrides.basePower = move.power;
    return new Move(gen, name, options);
  }
  // Golpe que a geração não tem: um golpe genérico com o tipo, a categoria e o poder da calculadora.
  return new Move(gen, 'Tackle', {
    ...options,
    overrides: {
      ...overrides,
      basePower: overrides.basePower ?? move.power ?? 1,
      type: typeName(moveType),
      category: move.category === 'special' ? 'Special' : 'Physical',
      flags: {},
    },
  });
}

/** Resultados da biblioteca → os 16 resultados de um acerto e, com Parental Bond, os do segundo. */
function rollsOf(damage) {
  if (typeof damage === 'number') return { rolls: Array(16).fill(damage), extraRolls: null };
  if (Array.isArray(damage[0])) return { rolls: damage[0], extraRolls: damage[1] ?? null };
  return { rolls: damage, extraRolls: null };
}

/**
 * Calcula os 16 resultados de um golpe (do menor para o maior) por acerto, no mesmo formato do motor antigo.
 * Golpes de vários acertos devolvem `hits` > 1: o total de um uso soma um resultado por acerto.
 * Com Parental Bond, `extraRolls` traz os resultados do segundo acerto.
 */
export function calculateDamage({ attacker: user, defender: target, move, field, defenderSide, attackerSide = NO_SIDE_CONDITIONS, targetMoved }) {
  if (!engine) throw new Error('A @smogon/calc ainda não carregou: chame loadCalcEngine() antes.');
  const attacker = withWeatherType(user, field);
  const defender = withWeatherType(target, field);
  const hp = defender.stats.hp;
  const breaksAbilities = MOLD_BREAKERS.has(attacker.ability) || IGNORES_ABILITY.has(move.slug);
  const defenderAbility = breaksAbilities && !UNBREAKABLE_ABILITIES.has(defender.ability) ? '' : defender.ability;
  const { moveType } = resolveMoveType(move, attacker, field);

  // Motivos de não acertar, em pt-BR, antes da conta.
  const defenderAirborne = airborneBy({ ...defender, ability: defenderAbility }, field);
  const reason = immunityReason({ attacker, move, moveType, defenderAbility, defenderAirborne, defenderSide, field });
  if (reason) return failed(reason, hp);
  const groundHitsFlying = moveType === 'ground' && (field.gravity || move.slug === 'thousand-arrows');
  let typeMultiplier = effectiveTypeMultiplier(moveType, defender.types, { field, move, attackerAbility: attacker.ability, groundHitsFlying });
  if (typeMultiplier === 0) return failed('O alvo é imune a este tipo de golpe.', hp);
  if (defenderAbility === 'wonder-guard' && typeMultiplier <= 1) return failed('Wonder Guard: só golpes super efetivos acertam.', hp);
  if (defenderAbility === 'tera-shell' && currentHp(defender) === hp) typeMultiplier = Math.min(typeMultiplier, 0.5);

  // Dano fixo (Seismic Toss, Super Fang, Counter, OHKO…): só a imunidade de tipo vale.
  const fixed = fixedDamage(move, { attacker, defender, defenderAbility });
  if (fixed?.reason) return failed(fixed.reason, hp);
  if (fixed) {
    return {
      rolls: fixed.rolls, extraRolls: null, hits: 1, min: fixed.rolls[0], max: fixed.rolls.at(-1),
      typeMultiplier, stab: false, crit: false, hp, moveType, fixed, variablePower: null, reason: null,
    };
  }

  const crit = !['battle-armor', 'shell-armor'].includes(defenderAbility)
    && Boolean(move.crit || ALWAYS_CRIT.has(move.slug) || attacker.volatiles?.critStage >= 3
      || (attacker.ability === 'merciless' && ['poison', 'toxic'].includes(defender.status)));

  const attackerSpeed = calcSpeed(attacker, attackerSide, field);
  const defenderSpeed = calcSpeed(defender, defenderSide, field);
  const variable = move.power ? null : variablePower(move, { attacker, defender, attackerItem: activeItem(attacker, field), attackerSpeed, defenderSpeed });
  if (variable?.reason) return failed(variable.reason, hp);

  const gen = generationOf(field, attacker, defender);
  // No turno simulado, quem age primeiro já está decidido: a velocidade da conta segue essa ordem.
  let attackerSpe;
  if (FIRST_STRIKE_MOVES.has(move.slug) && targetMoved !== undefined) {
    const first = strikesFirst(attackerSpeed, defenderSpeed, field, targetMoved);
    attackerSpe = first !== Boolean(field.trickRoom) ? defender.stats.spe + 1 : Math.max(1, defender.stats.spe - 1);
  }
  const holdsCrystal = /ium-z$/.test(attacker.item ?? '');
  const zItem = move.powered === 'z' && defenderSide.protect && !holdsCrystal ? Z_CRYSTALS[moveType] ?? null : null;
  const maxMove = move.powered === 'max' || move.powered === 'gmax';
  // Normalize não muda o tipo nem dá o bônus ao Hidden Power (lista noModifyType em data/abilities.ts do Showdown), mas
  // a biblioteca não tem o Hidden Power na lista dela: sem a habilidade, a conta fica a do simulador.
  const attackerAbility = attacker.ability === 'normalize' && move.slug === 'hidden-power' ? '' : attacker.ability;
  const normalizeMax = maxMove && attacker.ability === 'normalize' && moveType === 'normal';
  const attackerMon = toPokemon(gen, attacker, { ability: attackerAbility, spe: attackerSpe, maxMove, zItem });
  const defenderMon = toPokemon(gen, defender, { ability: defenderAbility });
  const throughProtect = FULL_THROUGH_PROTECT.has(move.slug);
  const engineField = toField(field, attackerSide, defenderSide, { throughProtect });
  const engineMove = toMove(gen, move, moveType, { crit, power: variable?.power, spread: field.spread, normalizeMax });
  // O golpe e o campo são montados a cada conta e descartados depois: a cópia que calculate() faz deles é dispensável.
  engineMove.clone = returnSelf;
  engineField.clone = returnSelf;
  const result = engine.calculate(gen, attackerMon, defenderMon, engineMove, engineField);
  const { rolls, extraRolls } = rollsOf(result.damage);
  if (rolls.every((roll) => roll === 0)) return failed('O golpe não causa dano nestas condições.', hp);

  const multiHit = move.maxHits > 1;
  const hits = multiHit && attacker.ability === 'skill-link' ? move.maxHits : Math.max(1, move.hits ?? 1);
  const { stab, stabMod } = stabOf(attacker, moveType);
  return {
    rolls,
    extraRolls,
    hits,
    min: rolls[0] * hits + (extraRolls?.[0] ?? 0),
    max: rolls.at(-1) * hits + (extraRolls?.at(-1) ?? 0),
    typeMultiplier,
    stab,
    stabMultiplier: Math.round((stabMod / 4096) * 100) / 100,
    crit: Boolean(result.move.isCrit) || crit,
    hp,
    moveType,
    breaksAbilities,
    fixed: null,
    variablePower: variable,
    reason: null,
    // Texto da conta no formato do Showdown, para conferir com calc.pokemonshowdown.com. Só montado se lido: custa
    // mais que a conta inteira, e o teste do meta do Esboço faz milhares delas.
    get showdownDesc() {
      return safeDesc(result);
    },
  };
}

function safeDesc(result) {
  try {
    return result.desc();
  } catch {
    return '';
  }
}
