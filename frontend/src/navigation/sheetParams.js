// Parâmetros da ficha no endereço: a aba de abertura (`?ficha=competitivo`), o modo dos dados competitivos
// (`?modo=champions`, igual nas abas Builds e Competitivo) e o formato do Champions (`?formato=<id>`), que é o mesmo
// da página Champions.
export const SHEET_TAB_PARAM = 'ficha';
export const SHEET_MODE_PARAM = 'modo';
export const SHEET_FORMAT_PARAM = 'formato';

/** Valor de `?ficha=` → aba da ficha. */
export const SHEET_TABS_BY_PARAM = { resumo: 'overview', golpes: 'moves', builds: 'builds', competitivo: 'competitive' };
