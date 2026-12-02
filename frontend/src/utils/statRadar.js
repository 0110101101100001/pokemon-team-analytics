// Geometria do hexágono de atributos do Comparar. A ordem dos vértices é a dos jogos: HP no alto e, no sentido do
// relógio, Ataque, Defesa, Velocidade, Def. Esp. e Atq. Esp.
export const RADAR_ORDER = ['hp', 'atk', 'def', 'spe', 'spd', 'spa'];

/**
 * Teto do hexágono: o maior valor arredondado para cima em múltiplos de 50, nunca abaixo de 150. Com o teto fixo em
 * 255, quase todo Pokémon virava um hexágono pequeno no centro e as diferenças sumiam.
 */
export function radarMax(statsList) {
  const highest = Math.max(0, ...statsList.filter(Boolean).flatMap((stats) => RADAR_ORDER.map((key) => stats[key] ?? 0)));
  return Math.max(150, Math.ceil(highest / 50) * 50);
}

/** Ponto do eixo `index` a uma fração `ratio` (0 a 1) do raio, com o centro em (cx, cy). */
export function radarPoint(index, ratio, { cx, cy, radius }) {
  const angle = -Math.PI / 2 + (index * Math.PI) / 3;
  return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
}

/** O polígono de um Pokémon no atributo `points` do SVG. */
export function radarPolygon(stats, max, frame) {
  return RADAR_ORDER.map((key, index) => radarPoint(index, Math.min((stats[key] ?? 0) / max, 1), frame).map((n) => n.toFixed(1)).join(','))
    .join(' ');
}
