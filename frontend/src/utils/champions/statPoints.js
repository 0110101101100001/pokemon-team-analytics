import { STAT_KEYS, STAT_LABELS } from '../stats';
import { MAX_POINTS, MAX_POINTS_TOTAL, pointsTotal } from '../teamRules';

/*
  Pontos de atributo do Pokémon Champions para o motor de dano. As mecânicas do Champions na @smogon/calc (a geração
  0) leem os pontos direto no campo de EVs: HP = base + pontos + 75 e os outros = (base + pontos + 20) × natureza, no
  nível 50. Por isso não há conversão aqui, só a validação: 0 a 32 por atributo, inteiros, e 66 no total.
*/

/** Problemas dos pontos, em português; lista vazia se valem. */
export function statPointErrors(points) {
  if (!points || typeof points !== 'object') return ['Sem pontos de atributo.'];
  const errors = [];
  for (const key of STAT_KEYS) {
    const value = points[key] ?? 0;
    if (!Number.isInteger(value) || value < 0 || value > MAX_POINTS) errors.push(`${STAT_LABELS[key]} com ${value}, fora de 0 a ${MAX_POINTS}.`);
  }
  const total = pointsTotal(points);
  if (total > MAX_POINTS_TOTAL) errors.push(`Total de ${total} pontos, acima de ${MAX_POINTS_TOTAL}.`);
  return errors;
}

export const validStatPoints = (points) => statPointErrors(points).length === 0;

/** Os pontos no formato que a biblioteca espera em `evs` (todos os atributos); null se não valem. */
export function engineStatPoints(points) {
  if (!validStatPoints(points)) return null;
  return Object.fromEntries(STAT_KEYS.map((key) => [key, points[key] ?? 0]));
}
