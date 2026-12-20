import { describe, expect, it } from 'vitest';
import allSets from '../data/gen9.json';
import { ARCHETYPES, archetypeFit } from './archetypes';
import { buildMeta } from './metaScore';
import { FIT_WEIGHT, createObjective, teamObjective } from './sketchObjective';
import { POOL, ROWS, battleData, sampleTeams } from './sketchFixtures';
import { sketchContext } from './sketchPlan';

const META = buildMeta(ROWS, POOL);
const contextFor = (archetypeKey) => sketchContext({ pool: POOL, meta: META, battleData, allSets, tier: 'gen9ou', archetypeKey });

describe('createObjective', () => {
  it.each(ARCHETYPES.map((archetype) => archetype.key))(
    'em %s, os perfis dão o mesmo objetivo de teamObjective(runGauntlet, archetypeFit)',
    (key) => {
      const ctx = contextFor(key);
      for (const team of sampleTeams(ctx.tierPool, 30, 11)) {
        const expected = teamObjective(ctx.rate(team), archetypeFit(team, ctx.archetype, ctx.meta));
        expect(ctx.objective.score(team.map((pokemon) => ctx.objective.profileOf(pokemon)))).toBeCloseTo(expected, 9);
      }
    },
  );

  it('o set do rascunho entra no perfil no lugar do set provável', () => {
    const ctx = contextFor('free');
    const [pokemon] = ctx.tierPool;
    const custom = { ...pokemon, set: { ...ctx.setOf(pokemon), level: 50 } };
    expect(ctx.objective.profileOf(custom)).not.toBe(ctx.objective.profileOf(pokemon));
    expect(ctx.objective.score([ctx.objective.profileOf(custom)])).toBeCloseTo(
      teamObjective(ctx.rate([custom]), archetypeFit([custom], ctx.archetype, ctx.meta)),
      9,
    );
  });

  it('sem o teste do meta, só o estilo conta', () => {
    const ctx = contextFor('balance');
    const objective = createObjective({ archetype: ctx.archetype, meta: ctx.meta });
    for (const team of sampleTeams(ctx.tierPool, 12, 5)) {
      const expected = FIT_WEIGHT * archetypeFit(team, ctx.archetype, ctx.meta).score;
      expect(objective.score(team.map((pokemon) => objective.profileOf(pokemon)))).toBeCloseTo(expected, 9);
    }
  });
});
