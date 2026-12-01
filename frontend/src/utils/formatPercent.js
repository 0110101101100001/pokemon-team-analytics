/** Percentual em pt-BR, com vírgula decimal e `digits` casas fixas: formatPercent(5.6, 2) → "5,60%". */
export const formatPercent = (value, digits = 1) =>
  `${Number(value ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
