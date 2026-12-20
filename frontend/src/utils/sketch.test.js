import { describe, expect, it } from 'vitest';
import allSets from '../data/gen9.json';
import { OU_POOL, OU_ROWS } from './__fixtures__/ouMeta';
import { archetypeByKey, archetypeFit } from './archetypes';
import { buildMeta } from './metaScore';
import { MAX_SHARED, diversitySpecies, excludedByStyle, sketchTeams } from './sketch';
import { META, POOL, ROWS, battleData, byName } from './sketchFixtures';
import { teamObjective } from './sketchObjective';
import { sketchContext } from './sketchPlan';
import { attachRoles } from './teamRoles';
import { TEAM_SIZE, speciesOf } from './teamScore';

const SEED = [byName('great-tusk')];
const namesOf = (variation) => variation.members.map((member) => member.pokemon.name);
const averageSpeed = (variation) =>
  variation.members.reduce((sum, member) => sum + META.baseStats.get(member.pokemon.name).spe, 0) / variation.members.length;

describe('sketchTeams', () => {
  const variations = sketchTeams(SEED, POOL, META);

  it('devolve 3 times completos que preservam o rascunho', () => {
    expect(variations).toHaveLength(3);
    for (const variation of variations) {
      expect(variation.members).toHaveLength(TEAM_SIZE);
      expect(variation.members[0]).toEqual({ pokemon: SEED[0], fromSeed: true });
      const species = variation.members.map((member) => speciesOf(member.pokemon));
      expect(new Set(species).size).toBe(TEAM_SIZE);
    }
  });

  it.each(['free', 'balance', 'rain', 'sun', 'hyperOffense'])(
    'em %s, variações dividem no máximo 2 Pokémon fora do rascunho e do setter',
    (key) => {
      const archetype = archetypeByKey(key);
      const result = sketchTeams(SEED, POOL, META, { archetype });
      expect(result.length).toBeGreaterThan(0);
      expect(MAX_SHARED).toBe(2);
      const diverse = result.map((variation) =>
        diversitySpecies(variation.members.filter((member) => !member.fromSeed), archetype, META));
      for (let i = 0; i < diverse.length; i += 1) {
        for (let j = i + 1; j < diverse.length; j += 1) {
          expect(diverse[i].filter((species) => diverse[j].includes(species)).length).toBeLessThanOrEqual(MAX_SHARED);
        }
      }
    },
  );

  it('cada variação traz título, quem cobre cada função e o encaixe com rótulo', () => {
    const [first] = sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('rain') });
    expect(first.title.startsWith('Chuva · ')).toBe(true);
    expect(first.roles.coveredBy['weather:rain']).toEqual(['pelipper']);
    expect(first.fit.label).toBe('Chuva');
  });

  it('nunca usa Pokémon fora do tier ou abaixo do uso mínimo', () => {
    const used = variations.flatMap(namesOf);
    expect(used).not.toContain('mewtwo');
    expect(used).not.toContain('pikachu');
  });

  it('respeita o "Não usar"', () => {
    const banned = ['kingambit', 'corviknight', 'gholdengo'];
    const result = sketchTeams(SEED, POOL, META, { banned });
    expect(result.length).toBeGreaterThan(0);
    for (const name of result.flatMap(namesOf)) expect(banned).not.toContain(name);
  });

  it('respeita a regra de no máximo 2 do mesmo tipo', () => {
    const result = sketchTeams(SEED, POOL, META, { maxPerType: 2 });
    expect(result.length).toBeGreaterThan(0);
    for (const variation of result) {
      const counts = {};
      for (const { pokemon } of variation.members) pokemon.types.forEach((type) => { counts[type] = (counts[type] ?? 0) + 1; });
      expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(2);
    }
  });

  it('Balance cobre Hazards, Hazard Control e Pivot em todos os times', () => {
    const result = sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('balance') });
    expect(result.length).toBeGreaterThan(0);
    for (const variation of result) expect(variation.roles.covered).toEqual(['hazards', 'removal', 'pivot']);
  });

  it('Chuva sempre traz o setter e nunca um setter de outro clima', () => {
    const result = sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('rain') });
    expect(result.length).toBeGreaterThan(0);
    for (const variation of result) {
      expect(namesOf(variation)).toContain('pelipper');
      expect(namesOf(variation)).not.toContain('torkoal');
    }
  });

  it('Trick Room sai mais lento do que Hyper Offense com o mesmo meta', () => {
    const trickRoom = sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('trickRoom') });
    const hyperOffense = sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('hyperOffense') });
    expect(trickRoom.length).toBeGreaterThan(0);
    expect(hyperOffense.length).toBeGreaterThan(0);
    const slowest = Math.max(...trickRoom.map(averageSpeed));
    const fastest = Math.min(...hyperOffense.map(averageSpeed));
    expect(slowest).toBeLessThan(fastest);
  });

  it('a nota de cada time vem de `rate` e a ordem é a do objetivo', () => {
    const rate = (team) => ({ score: team.some((member) => member.name === 'corviknight') ? 90 : 40, threats: [] });
    const result = sketchTeams(SEED, POOL, META, { rate });
    expect(result.length).toBeGreaterThan(1);
    for (const variation of result) {
      expect(variation.gauntlet.score).toBe(namesOf(variation).includes('corviknight') ? 90 : 40);
    }
    const objectives = result.map((variation) => teamObjective(variation.gauntlet, variation.fit));
    expect(objectives).toEqual([...objectives].sort((a, b) => b - a));
  });

  it('com o rascunho vazio, monta times inteiros do zero', () => {
    const result = sketchTeams([], POOL, META);
    expect(result.length).toBeGreaterThan(0);
    for (const variation of result) {
      expect(variation.members).toHaveLength(TEAM_SIZE);
      expect(variation.members.every((member) => !member.fromSeed)).toBe(true);
      expect(new Set(variation.members.map((member) => speciesOf(member.pokemon))).size).toBe(TEAM_SIZE);
    }
  });

  it('devolve [] para rascunho cheio, meta vazio ou estilo impossível', () => {
    expect(sketchTeams(POOL.slice(0, TEAM_SIZE), POOL, META)).toEqual([]);
    expect(sketchTeams(SEED, POOL, null)).toEqual([]);
    expect(sketchTeams(SEED, POOL, attachRoles(buildMeta([], POOL), POOL, battleData))).toEqual([]);
    // Stall pede Cleric, e ninguém neste meta tem Heal Bell, Aromatherapy ou Wish.
    expect(sketchTeams(SEED, POOL, META, { archetype: archetypeByKey('stall') })).toEqual([]);
  });
});

// Maior ganho de objetivo entre todas as trocas de um Pokémon que a busca poderia fazer (fora do rascunho, dentro do
// tier e das regras do estilo, sem perder função obrigatória). ≤ 0 quer dizer que nenhuma troca melhora o time.
function bestSwapGain(ctx, team, seedSize) {
  const objectiveOf = (members) => teamObjective(ctx.rate(members), archetypeFit(members, ctx.archetype, ctx.meta));
  const current = objectiveOf(team);
  let best = -Infinity;
  for (let slot = seedSize; slot < team.length; slot += 1) {
    const rest = team.filter((_, index) => index !== slot);
    for (const candidate of ctx.tierPool) {
      if (rest.some((pokemon) => speciesOf(pokemon) === speciesOf(candidate)) || speciesOf(candidate) === speciesOf(team[slot])) continue;
      if (excludedByStyle(candidate, ctx.archetype, ctx.meta)) continue;
      const next = team.map((pokemon, index) => (index === slot ? candidate : pokemon));
      if (archetypeFit(next, ctx.archetype, ctx.meta).missing.some((role) => ctx.archetype.required.includes(role))) continue;
      best = Math.max(best, objectiveOf(next) - current);
    }
  }
  return best;
}

const teamOf = (variation) => variation.members.map((member) => member.pokemon);
const keyOf = (team) => team.map(speciesOf).sort().join('|');

describe('sketchTeams com o teste do meta', () => {
  const ctx = sketchContext({ pool: POOL, meta: buildMeta(ROWS, POOL), battleData, allSets, tier: 'gen9ou', archetypeKey: 'balance' });
  const picksOf = (variation) => diversitySpecies(variation.members.filter((member) => !member.fromSeed), ctx.archetype, ctx.meta);

  it('as variações saem do maior objetivo para o menor, com o teste do meta completo de cada time', () => {
    const variations = ctx.sketch(SEED);
    expect(variations.length).toBeGreaterThan(1);
    const objectives = variations.map((variation) => teamObjective(variation.gauntlet, variation.fit));
    expect(objectives).toEqual([...objectives].sort((a, b) => b - a));
    for (const variation of variations) {
      expect(variation.gauntlet).toEqual(ctx.rate(teamOf(variation)));
      expect(variation.gauntlet.threats).toHaveLength(ctx.gauntlet.threats.length);
    }
  });

  it('`exclude` tira uma composição e `avoid` limita os Pokémon em comum', () => {
    const [best] = ctx.sketch(SEED, { variants: 1 });
    const [other] = ctx.sketch(SEED, { variants: 1, exclude: [keyOf(teamOf(best))] });
    expect(keyOf(teamOf(other))).not.toBe(keyOf(teamOf(best)));
    const [apart] = ctx.sketch(SEED, { variants: 1, avoid: [picksOf(best)] });
    expect(picksOf(apart).filter((species) => picksOf(best).includes(species)).length).toBeLessThanOrEqual(MAX_SHARED);
  });
});

// Com os 34 mais usados do OU real, uma busca gulosa (um time por vez, sem trocas) entrega times que melhoram
// com uma troca; a busca do esboço não.
describe('sketchTeams no meta real do OU', () => {
  const meta = buildMeta(OU_ROWS, OU_POOL);
  const contextFor = (archetypeKey) => sketchContext({ pool: OU_POOL, meta, battleData, allSets, tier: 'gen9ou', archetypeKey });

  it.each(['free', 'hyperOffense', 'balance', 'stall', 'sun'])('em %s, o melhor time do zero não melhora com nenhuma troca de um Pokémon', (key) => {
    const ctx = contextFor(key);
    const [best] = ctx.sketch([], { variants: 1 });
    expect(best).toBeDefined();
    expect(bestSwapGain(ctx, teamOf(best), 0)).toBeLessThanOrEqual(1e-9);
  });

  it('com rascunho, o rascunho fica e o resto também não melhora com uma troca', () => {
    const ctx = contextFor('free');
    const seed = [OU_POOL.find((pokemon) => pokemon.name === 'kingambit')];
    const [best] = ctx.sketch(seed, { variants: 1 });
    expect(best.members[0]).toMatchObject({ pokemon: seed[0], fromSeed: true });
    expect(bestSwapGain(ctx, teamOf(best), seed.length)).toBeLessThanOrEqual(1e-9);
  });
});
