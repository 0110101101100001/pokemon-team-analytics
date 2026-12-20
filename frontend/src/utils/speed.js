import { activeItem, applyBoost, applyMod, chainMods, paradoxStat, RAIN, SUN } from './battleRules';

/** Velocidade efetiva em batalha: estágios, Choice Scarf, Tailwind, paralisia e habilidades de clima e terreno. */
export function calcSpeed(side, sideConditions, field) {
  const item = activeItem(side, field);
  let speed = applyBoost(side.stats.spe, side.boosts.spe);
  const mods = [];
  if (item === 'choice-scarf' && !side.dynamax) mods.push(6144);
  if (sideConditions.tailwind) mods.push(8192);
  if (side.ability === 'swift-swim' && RAIN.has(field.weather)) mods.push(8192);
  if (side.ability === 'chlorophyll' && SUN.has(field.weather)) mods.push(8192);
  if (side.ability === 'sand-rush' && field.weather === 'sand') mods.push(8192);
  if (side.ability === 'slush-rush' && field.weather === 'snow') mods.push(8192);
  if (side.ability === 'surge-surfer' && field.terrain === 'electric') mods.push(8192);
  if (side.ability === 'quick-feet' && side.status) mods.push(6144);
  if (side.ability === 'slow-start') mods.push(2048);
  if (paradoxStat(side, field) === 'spe') mods.push(6144);
  speed = applyMod(speed, chainMods(mods));
  if (side.status === 'paralysis' && side.ability !== 'quick-feet') speed = Math.floor(speed / 2);
  return speed;
}
