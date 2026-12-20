import { archetypeByKey } from './archetypes';
import { gauntletMember, prepareGauntlet, runGauntlet } from './gauntlet';
import { excludedByStyle, sketchTeams, tierPoolOf } from './sketch';
import { explainPick } from './sketchExplain';
import { createObjective } from './sketchObjective';
import { probableSet } from './sketchSets';
import { attachRoles } from './teamRoles';
import { tierKeyOf } from './tiers';

// O meta com funções sai uma vez por meta (um por tier); as ameaças do teste do meta, uma vez por meta e clima.
const prepared = new WeakMap();

function prepare(meta, pool, battleData) {
  let entry = prepared.get(meta);
  if (!entry) {
    entry = { roleMeta: attachRoles(meta, pool, battleData), gauntlets: new Map(), sets: new Map() };
    prepared.set(meta, entry);
  }
  return entry;
}

function gauntletFor(entry, { pool, allSets, battleData, tier, weather }) {
  let gauntlet = entry.gauntlets.get(weather);
  if (!gauntlet) {
    gauntlet = prepareGauntlet({ meta: entry.roleMeta, pool, allSets, battleData, tierKey: tierKeyOf(tier), weather });
    entry.gauntlets.set(weather, gauntlet);
  }
  return gauntlet;
}

const hasMoves = (set) => set?.moves?.some(Boolean);

/**
 * Tudo o que o esboço e as edições usam, montado uma vez por meta, clima e plano:
 * { meta (com funções), pool, tierPool, gauntlet, archetype, constraints, allSets, battleData, tierKey, setOf, rate,
 *   objective, sketch, explain }.
 * - `setOf(pokemon)`: o set do próprio Pokémon quando ele tem golpes (rascunho), senão o mais provável do tier;
 * - `rate(team)`: nota do teste do meta de um time de entradas (com `set` opcional);
 * - `objective`: o objetivo da busca do esboço, com o teste do meta (ver createObjective);
 * - `sketch(seed, options)`: sketchTeams com as regras do plano (opções extras: variants, avoid, exclude);
 * - `explain(pick, team)`: os motivos de um Pokémon adicionado, no formato do card.
 */
export function sketchContext({ pool, meta, battleData, allSets, tier, archetypeKey, banned = [], maxPerType = null, minUsage = 1 }) {
  const entry = prepare(meta, pool, battleData);
  const { roleMeta, sets } = entry;
  const archetype = archetypeByKey(archetypeKey);
  const gauntlet = gauntletFor(entry, { pool, allSets, battleData, tier, weather: archetype.weather ?? '' });
  const tierKey = tierKeyOf(tier);
  const constraints = { banned: new Set(banned), maxPerType, minUsage };

  const probable = (pokemon) => {
    let set = sets.get(pokemon.name);
    if (!set) {
      const smogonName = roleMeta.names.get(pokemon.name);
      set = probableSet({ smogonName, tierKey, allSets, stat: roleMeta.stats.get(smogonName), battleData });
      sets.set(pokemon.name, set);
    }
    return set;
  };
  const setOf = (pokemon) => (hasMoves(pokemon.set) ? pokemon.set : probable(pokemon));
  const memberOf = (pokemon) => gauntletMember(pokemon, setOf(pokemon), battleData);
  const rate = (team) => runGauntlet(gauntlet, team.map(memberOf));
  const objective = createObjective({ archetype, meta: roleMeta, gauntlet, memberOf });
  const sketch = (seed, options = {}) => sketchTeams(seed, pool, roleMeta, {
    archetype,
    banned,
    maxPerType,
    minUsage,
    objective,
    rate,
    ...options,
  });
  const explain = (pick, team) =>
    explainPick(pick, roleMeta, new Set(team.map((pokemon) => roleMeta.names.get(pokemon.name)).filter(Boolean)), setOf(pick.pokemon));

  return {
    meta: roleMeta,
    pool,
    tierPool: tierPoolOf(pool, roleMeta, minUsage, constraints.banned),
    gauntlet,
    archetype,
    constraints,
    allSets,
    battleData,
    tierKey,
    setOf,
    rate,
    objective,
    sketch,
    explain,
  };
}

/**
 * Calcula os duelos da pool do tier contra o teste do meta em lotes, esperando `pause()` (uma Promise) entre eles para
 * a página não travar. Os duelos ficam no cache do meta e do clima: a busca do esboço depois só lê o cache.
 */
export async function warmSketch(ctx, pause, batch = 8) {
  const candidates = ctx.tierPool.filter((pokemon) => !excludedByStyle(pokemon, ctx.archetype, ctx.meta));
  for (let start = 0; start < candidates.length; start += batch) {
    candidates.slice(start, start + batch).forEach((pokemon) => ctx.objective.profileOf(pokemon));
    await pause();
  }
}

/**
 * O esboço completo em um contexto já montado: busca dos times no estilo e nota de cada um no teste do meta (com o
 * clima do estilo). `seed` são os membros do time atual (com `set`); os do rascunho usam o próprio set quando ele
 * tem golpes, os outros, o set mais provável do tier. Cada membro sai com `set`, e os adicionados também com `explain`.
 */
export const planSketch = ({ seed, ...plan }) => sketchVariations(sketchContext(plan), seed);

/** As variações de planSketch para um contexto de sketchContext. */
export function sketchVariations(ctx, seed) {
  return ctx.sketch(seed).map((variation) => {
    const team = variation.members.map(({ pokemon }) => pokemon);
    return {
      ...variation,
      members: variation.members.map((member) => ({
        ...member,
        set: ctx.setOf(member.pokemon),
        ...(!member.fromSeed && { explain: ctx.explain(member, team) }),
      })),
    };
  });
}
