// Pais de um golpe de ovo: as espécies que cruzam com o filhote (utils/breeding.js) e que conhecem o golpe no jogo.
// Os dados de quem conhece vêm de public/data/egg-parents/<golpe>.json (scripts/build-egg-parents.mjs).

import { EVOLUTION_LEVEL, levelOrder } from './moveLevels';

// Depois dos que aprendem por nível: máquina, tutor e, por último, quem também só o recebe por ovo (uma corrente).
const WAY_ORDER = { m: 1000, t: 1001, e: 1002 };
const wayOrder = (way) => (typeof way === 'number' ? levelOrder(way) : WAY_ORDER[way]);

/**
 * Como cada espécie conhece o golpe no jogo: Map id → nível (0 = ao evoluir), "m", "t" ou "e".
 * `data` é o arquivo do golpe; `versionGroups`, os do jogo (base e DLCs). Fica o jeito mais direto.
 */
export function knownBy(data, versionGroups) {
  const known = new Map();
  for (const group of versionGroups) {
    for (const [id, way] of data?.[group] ?? []) {
      const current = known.get(id);
      if (current === undefined || wayOrder(way) < wayOrder(current)) known.set(id, way);
    }
  }
  return known;
}

/** Os parceiros que conhecem o golpe, como [{ entry, way }], dos que aprendem por nível aos da corrente de ovo. */
export function eggMoveParents(partners, known) {
  const seen = new Set();
  const parents = [];
  for (const entry of partners) {
    if (seen.has(entry.id) || !known.has(entry.id)) continue;
    seen.add(entry.id);
    parents.push({ entry, way: known.get(entry.id) });
  }
  return parents.sort((a, b) => wayOrder(a.way) - wayOrder(b.way) || a.entry.id - b.entry.id);
}

/** Rótulo curto e dica de como o pai conhece o golpe. */
export function wayLabel(way) {
  if (way === EVOLUTION_LEVEL) return { text: 'Evo.', title: 'Aprende ao evoluir' };
  if (typeof way === 'number') return { text: `Nv. ${way}`, title: `Aprende no nível ${way}` };
  if (way === 'm') return { text: 'TM', title: 'Aprende por máquina' };
  if (way === 't') return { text: 'Tutor', title: 'Aprende com tutor' };
  return { text: 'Ovo', title: 'Também só aprende por ovo: precisa ter vindo de outro pai' };
}
