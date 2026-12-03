import OFFICIAL_NAMES from '../data/move-names.json';
import { formatSlug } from './filters';

/**
 * Nome em inglês de um golpe pelo slug da PokéAPI. O slug perde hífens, apóstrofos e vírgulas do nome ("u-turn" vira
 * U Turn), então os que mudam vêm de data/move-names.json (scripts/build-move-names.mjs); o resto é o slug com
 * iniciais maiúsculas.
 */
export const moveName = (slug) => (slug ? OFFICIAL_NAMES[slug] ?? formatSlug(slug) : '');
