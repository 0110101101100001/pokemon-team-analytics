import { TIERS } from '../data/tiers';
import { tierLabel } from './smogonSets';

/** Tiers de singles, com o nome das builds ("Little Cup"). Doubles fica de fora: a pontuação é de singles. */
export const SINGLES_TIERS = TIERS.filter(({ key }) => key !== 'doublesou')
  .map((tier) => ({ ...tier, label: tierLabel(tier.key) }));

/** Nome do tier para exibir ("gen9ou" → "OU"); um valor desconhecido volta como veio. */
export const tierLabelOf = (tier) => SINGLES_TIERS.find((option) => option.value === tier)?.label ?? tier;

export const DEFAULT_TIER = 'gen9ou';

const KEY_BY_TIER = new Map(SINGLES_TIERS.map(({ value, key }) => [value, key]));

/** 'gen9uu' → 'uu'. */
export const tierKeyOf = (tier) => KEY_BY_TIER.get(tier) ?? tier.replace(/^gen\d+/, '');

export const isSinglesTier = (tier) => KEY_BY_TIER.has(tier);
