import OFFICIAL_NAMES from '../data/item-names.json';
import { formatSlug } from './filters';

const MACHINE = /^(tm|tr|hm)(\d+)$/;

/**
 * Nome em inglês de um item pelo slug da PokéAPI. O slug perde apóstrofos, pontos, acentos e hífens do nome
 * ("kings-rock"), então os que mudam vêm de data/item-names.json (scripts/build-items.mjs); TM01, TR12 e HM05 seguem
 * uma regra só; o resto é o slug com iniciais maiúsculas.
 */
export function itemName(slug) {
  if (!slug) return '';
  const official = OFFICIAL_NAMES[slug];
  if (official) return official;
  const machine = MACHINE.exec(slug);
  return machine ? `${machine[1].toUpperCase()}${machine[2]}` : formatSlug(slug);
}
