// Alguns textos de efeito da PokéAPI escrevem porcentagens como número misto: "evasion by 1/9 (11 1/9%)" (Bright
// Powder). Na tela, "11 1/9%" parece "11" seguido de "1/9%"; vira decimal com uma casa, no formato do texto (inglês).
const MIXED_PERCENT = /\b(\d+) (\d+)\/(\d+)%/g;

/** O texto de efeito com as porcentagens em número misto escritas em decimal ("11 1/9%" → "11.1%"). */
export function tidyEffectText(text) {
  if (!text) return text;
  return text.replace(MIXED_PERCENT, (match, whole, numerator, denominator) => {
    const value = Number(whole) + Number(numerator) / Number(denominator);
    return Number.isFinite(value) ? `${Number(value.toFixed(1))}%` : match;
  });
}
