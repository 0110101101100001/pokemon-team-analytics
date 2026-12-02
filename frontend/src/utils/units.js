// Altura e peso no sistema escolhido em Preferências: metros e quilos, ou pés/polegadas e libras.
const FEET_PER_METER = 3.28084;
const POUNDS_PER_KG = 2.20462;

const decimal = (value, digits) =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "2,0 m" ou 6′07″ (pés e polegadas, como nos jogos em inglês). `digits` vale só para metros. */
export function formatHeight(meters, units = 'metric', digits = 1) {
  if (units !== 'imperial') return `${decimal(meters, digits)} m`;
  const totalInches = Math.round(meters * FEET_PER_METER * 12);
  return `${Math.floor(totalInches / 12)}′${String(totalInches % 12).padStart(2, '0')}″`;
}

/** "100,0 kg" ou "220,5 lb". */
export const formatWeight = (kg, units = 'metric') =>
  units === 'imperial' ? `${decimal(kg * POUNDS_PER_KG, 1)} lb` : `${decimal(kg, 1)} kg`;

/** Rótulo da barra de escala (comprimento redondo em metros): "0,5 m", "2 m" ou o mesmo em pés ("1,6 ft"). */
export function formatScaleBar(meters, units = 'metric') {
  if (units !== 'imperial') return `${decimal(meters, meters < 1 ? 1 : 0)} m`;
  const feet = meters * FEET_PER_METER;
  return `${decimal(feet, feet < 10 ? 1 : 0)} ft`;
}
