import { beforeAll, describe, expect, it } from 'vitest';
import { createField, createMoveSlot, createSideConditions, resolveSlot } from '../components/calc/calcState';
import battleData from '../data/battle-data.json';
import { moveSummaryOf } from './battleData';
import OLD_ENGINE from './__fixtures__/oldEngineRolls.json';
import { calculateDamage as newDamage, loadCalcEngine } from './calcEngine';

/*
  Paridade entre o motor antigo (a fórmula própria que ficava em utils/damage) e a @smogon/calc (utils/calcEngine) em
  batalhas simples. Os resultados do motor antigo ficaram gravados em __fixtures__/oldEngineRolls.json quando ele saiu;
  cada cenário compara os 16 resultados de um acerto com eles. As divergências esperadas ficam em DIVERGENCES, com o resultado certo e a
  fonte em docs/calc-parity.md; o teste falha se uma divergência some ou aparece sem estar registrada.
*/

const NEUTRAL = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const mon = (species, types, stats, extra = {}) => ({
  species, level: 50, types, originalTypes: types, tera: '', boosts: { ...NEUTRAL, ...extra.boosts },
  item: '', ability: '', status: '', stats, ...extra, ...(extra.boosts ? { boosts: { ...NEUTRAL, ...extra.boosts } } : {}),
});

// Atributos no nível 50 (IV 31), com as distribuições comuns.
const GARCHOMP = ['garchomp', ['dragon', 'ground'], { hp: 183, atk: 182, def: 115, spa: 100, spd: 105, spe: 169 }];
const SNORLAX = ['snorlax', ['normal'], { hp: 267, atk: 162, def: 85, spa: 85, spd: 130, spe: 50 }];
const HEATRAN = ['heatran', ['fire', 'steel'], { hp: 198, atk: 110, def: 126, spa: 182, spd: 126, spe: 129 }];
const DRAGONITE = ['dragonite', ['dragon', 'flying'], { hp: 198, atk: 186, def: 115, spa: 120, spd: 120, spe: 132 }];
const CORVIKNIGHT = ['corviknight', ['flying', 'steel'], { hp: 205, atk: 107, def: 125, spa: 63, spd: 105, spe: 87 }];
const CHARIZARD = ['charizard', ['fire', 'flying'], { hp: 153, atk: 104, def: 98, spa: 161, spd: 105, spe: 152 }];
const RILLABOOM = ['rillaboom', ['grass'], { hp: 207, atk: 177, def: 110, spa: 72, spd: 90, spe: 137 }];
const SCIZOR = ['scizor', ['bug', 'steel'], { hp: 177, atk: 182, def: 120, spa: 63, spd: 100, spe: 85 }];
const ROTOM = ['rotom-wash', ['electric', 'water'], { hp: 157, atk: 76, def: 127, spa: 125, spd: 127, spe: 106 }];
const BRONZONG = ['bronzong', ['steel', 'psychic'], { hp: 167, atk: 109, def: 136, spa: 99, spd: 136, spe: 53 }];
const CHANSEY = ['chansey', ['normal'], { hp: 357, atk: 25, def: 50, spa: 55, spd: 125, spe: 70 }];

const SCENARIOS = [
  { name: 'STAB neutro', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake' },
  { name: 'eficácia 4×', attacker: GARCHOMP, defender: HEATRAN, move: 'earthquake' },
  { name: 'eficácia 2×', attacker: GARCHOMP, defender: DRAGONITE, move: 'dragon-claw' },
  { name: 'eficácia 0,5×', attacker: GARCHOMP, defender: HEATRAN, move: 'dragon-claw' },
  { name: 'eficácia 0,25×', attacker: RILLABOOM, defender: HEATRAN, move: 'wood-hammer' },
  { name: 'eficácia 0', attacker: GARCHOMP, defender: CORVIKNIGHT, move: 'earthquake' },
  { name: 'crítico', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', crit: true },
  { name: 'sol com Fire', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', field: { weather: 'sun' } },
  { name: 'chuva com Fire', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', field: { weather: 'rain' } },
  { name: 'Electric Terrain', attacker: ROTOM, defender: SNORLAX, move: 'thunderbolt', field: { terrain: 'electric' } },
  { name: 'Grassy Terrain no Earthquake', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', field: { terrain: 'grassy' } },
  { name: 'Reflect', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', side: { reflect: true } },
  { name: 'Light Screen', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', side: { lightScreen: true } },
  { name: 'queimadura', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', attackerExtra: { status: 'burn' } },
  { name: '+2 de Atk', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', attackerExtra: { boosts: { atk: 2 } } },
  { name: '-1 de Atk (Intimidate já aplicado)', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', attackerExtra: { boosts: { atk: -1 } } },
  { name: '+2 de Def do alvo', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', defenderExtra: { boosts: { def: 2 } } },
  { name: 'Life Orb', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', attackerExtra: { item: 'life-orb' } },
  { name: 'Choice Band', attacker: GARCHOMP, defender: SNORLAX, move: 'earthquake', attackerExtra: { item: 'choice-band' } },
  { name: 'Choice Specs', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', attackerExtra: { item: 'choice-specs' } },
  { name: 'Assault Vest', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', defenderExtra: { item: 'assault-vest' } },
  { name: 'Expert Belt', attacker: GARCHOMP, defender: HEATRAN, move: 'earthquake', attackerExtra: { item: 'expert-belt' } },
  { name: 'Occa Berry', attacker: CHARIZARD, defender: SCIZOR, move: 'flamethrower', defenderExtra: { item: 'occa-berry' } },
  { name: 'Mystic Water', attacker: ROTOM, defender: SNORLAX, move: 'hydro-pump', attackerExtra: { item: 'mystic-water' } },
  { name: 'Adaptability', attacker: ['porygon-z', ['normal'], { hp: 192, atk: 100, def: 90, spa: 205, spd: 95, spe: 156 }], defender: HEATRAN, move: 'tri-attack', attackerExtra: { ability: 'adaptability' } },
  { name: 'Huge Power', attacker: ['azumarill', ['water', 'fairy'], { hp: 207, atk: 112, def: 100, spa: 72, spd: 100, spe: 70 }], defender: SNORLAX, move: 'aqua-jet', attackerExtra: { ability: 'huge-power' } },
  { name: 'Multiscale com HP cheio', attacker: GARCHOMP, defender: DRAGONITE, move: 'dragon-claw', defenderExtra: { ability: 'multiscale' } },
  { name: 'Levitate', attacker: GARCHOMP, defender: BRONZONG, move: 'earthquake', defenderExtra: { ability: 'levitate' } },
  { name: 'Thick Fat', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', defenderExtra: { ability: 'thick-fat' } },
  { name: 'Tough Claws', attacker: ['charizard-mega-x', ['fire', 'dragon'], { hp: 153, atk: 182, def: 131, spa: 182, spd: 105, spe: 152 }], defender: SNORLAX, move: 'dragon-claw', attackerExtra: { ability: 'tough-claws', item: 'charizardite-x' } },
  { name: 'Sheer Force', attacker: ['landorus', ['ground', 'flying'], { hp: 165, atk: 145, def: 110, spa: 167, spd: 100, spe: 153 }], defender: HEATRAN, move: 'earth-power', attackerExtra: { ability: 'sheer-force' } },
  { name: 'vários acertos (Bullet Seed ×3)', attacker: RILLABOOM, defender: SNORLAX, move: 'bullet-seed', hits: 3 },
  { name: 'Skill Link (Tail Slap ×5)', attacker: ['cinccino', ['normal'], { hp: 151, atk: 147, def: 80, spa: 85, spd: 80, spe: 167 }], defender: HEATRAN, move: 'tail-slap', hits: 5, attackerExtra: { ability: 'skill-link' } },
  { name: 'Low Kick (peso)', attacker: ['conkeldurr', ['fighting'], { hp: 212, atk: 211, def: 115, spa: 75, spd: 85, spe: 65 }], defender: SNORLAX, move: 'low-kick', defenderExtra: { weight: 460 }, attackerExtra: { weight: 87 } },
  { name: 'Heavy Slam (peso)', attacker: ['copperajah', ['steel'], { hp: 229, atk: 182, def: 90, spa: 100, spd: 90, spe: 50 }], defender: CHARIZARD, move: 'heavy-slam', attackerExtra: { weight: 650 }, defenderExtra: { weight: 90.5 } },
  { name: 'Gyro Ball (velocidade)', attacker: BRONZONG, defender: GARCHOMP, move: 'gyro-ball' },
  { name: 'Eruption com metade do HP', attacker: HEATRAN, defender: SNORLAX, move: 'eruption', attackerExtra: { currentHp: 99 } },
  { name: 'Seismic Toss (dano fixo)', attacker: CHANSEY, defender: SNORLAX, move: 'seismic-toss' },
  { name: 'Super Fang (dano fixo)', attacker: ['raticate', ['normal'], { hp: 162, atk: 133, def: 80, spa: 70, spd: 90, spe: 149 }], defender: SNORLAX, move: 'super-fang' },
  { name: 'Tera do mesmo tipo', attacker: CHARIZARD, defender: SNORLAX, move: 'flamethrower', attackerExtra: { tera: 'fire', types: ['fire'] } },
  { name: 'Tera de outro tipo', attacker: GARCHOMP, defender: ['gardevoir', ['psychic', 'fairy'], { hp: 175, atk: 85, def: 85, spa: 177, spd: 135, spe: 132 }], move: 'iron-head', attackerExtra: { tera: 'steel', types: ['steel'] } },
  { name: 'Mega (Charizard-Mega-Y no sol)', attacker: ['charizard-mega-y', ['fire', 'flying'], { hp: 153, atk: 124, def: 98, spa: 211, spd: 135, spe: 152 }], defender: SNORLAX, move: 'heat-wave', field: { weather: 'sun' }, attackerExtra: { ability: 'drought', item: 'charizardite-y' } },
  { name: 'Knock Off com item', attacker: SCIZOR, defender: SNORLAX, move: 'knock-off', defenderExtra: { item: 'leftovers' } },
  { name: 'Facade com queimadura', attacker: SNORLAX, defender: HEATRAN, move: 'facade', attackerExtra: { status: 'burn' } },
];

// Cenário → resultado esperado de cada motor quando divergem (ver docs/calc-parity.md).
const DIVERGENCES = {
  // O motor antigo não tem Tough Claws (×1,3 nos golpes de contato).
  'Tough Claws': { antigo: '97-115', novo: '126-148' },
  // O motor antigo usa poder 150 sempre; o certo é 150 × HP atual ÷ HP máximo (75 com metade do HP).
  'Eruption com metade do HP': { antigo: '118-141', novo: '60-72' },
};

const summary = (slug) => moveSummaryOf(battleData, slug);
function build({ attacker, defender, move, hits, crit, field: fieldExtra = {}, side = {}, attackerExtra = {}, defenderExtra = {} }) {
  const field = { ...createField(), ...fieldExtra };
  const a = mon(...attacker, attackerExtra);
  const d = mon(...defender, defenderExtra);
  const slot = { ...createMoveSlot(summary(move)), crit: Boolean(crit) };
  if (hits) slot.hits = hits;
  const resolved = resolveSlot(slot, null, { attacker: a, field });
  return { attacker: a, defender: d, move: resolved, field, defenderSide: { ...createSideConditions(), ...side }, attackerSide: createSideConditions() };
}

// Resultado do motor antigo gravado: { rolls, hits } ou { reason }.
const oldDamage = (name) => OLD_ENGINE[name];
const outcome = (result) => (result.reason ? 'falha' : `${result.rolls[0]}-${result.rolls.at(-1)}${result.hits > 1 ? ` ×${result.hits}` : ''}`);

beforeAll(async () => {
  await loadCalcEngine();
});

describe('paridade com o motor antigo em simples', () => {
  it('tem pelo menos 40 cenários', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(40);
  });

  it.each(SCENARIOS.map((scenario) => [scenario.name, scenario]))('%s', (name, scenario) => {
    const args = build(scenario);
    const before = oldDamage(name);
    const after = newDamage(args);
    const known = DIVERGENCES[name];
    if (known) {
      expect({ antigo: outcome(before), novo: outcome(after) }).toEqual(known);
      return;
    }
    expect(outcome(after)).toBe(outcome(before));
    if (!before.reason) expect(after.rolls).toEqual(before.rolls);
  });
});
