import { getTypeLanguage, useTypeLanguage } from './typeLanguage';

// Rótulos em pt-BR de tipos, atributos e categorias de golpe. Nomes de golpes, itens e habilidades ficam em inglês
// (padrão do competitivo) e não passam por aqui. Os tipos seguem a preferência de idioma (typeLanguage.js): em
// inglês, o nome é o próprio slug ("fire" → "Fire").

export const TYPE_LABELS = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  electric: 'Elétrico',
  grass: 'Planta',
  ice: 'Gelo',
  fighting: 'Lutador',
  poison: 'Venenoso',
  ground: 'Terrestre',
  flying: 'Voador',
  psychic: 'Psíquico',
  bug: 'Inseto',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  dark: 'Sombrio',
  steel: 'Aço',
  fairy: 'Fada',
  stellar: 'Estelar',
  unknown: 'Desconhecido',
  shadow: 'Sombra',
};

// Siglas de três letras para os cabeçalhos estreitos da tabela de tipos.
export const TYPE_ABBREVIATIONS = {
  normal: 'NOR', fire: 'FOG', water: 'ÁGU', electric: 'ELÉ', grass: 'PLA', ice: 'GEL',
  fighting: 'LUT', poison: 'VEN', ground: 'TER', flying: 'VOA', psychic: 'PSÍ', bug: 'INS',
  rock: 'PED', ghost: 'FAN', dragon: 'DRA', dark: 'SOM', steel: 'AÇO', fairy: 'FAD',
};
// As mesmas siglas em inglês (as do Showdown e das tabelas da comunidade).
const TYPE_ABBREVIATIONS_EN = {
  normal: 'NOR', fire: 'FIR', water: 'WAT', electric: 'ELE', grass: 'GRA', ice: 'ICE',
  fighting: 'FIG', poison: 'POI', ground: 'GRO', flying: 'FLY', psychic: 'PSY', bug: 'BUG',
  rock: 'ROC', ghost: 'GHO', dragon: 'DRA', dark: 'DAR', steel: 'STE', fairy: 'FAI',
};

const capitalizeWords = (slug) => slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

/** Nome do tipo no idioma escolhido nas Preferências (ou em `language`, quando um useMemo precisa dele na dependência). */
export function typeLabel(type, language = getTypeLanguage()) {
  if (!type) return '';
  return language === 'en' ? capitalizeWords(type) : TYPE_LABELS[type] ?? capitalizeWords(type);
}

/** Sigla de três letras do tipo, no idioma escolhido. */
export const typeAbbreviation = (type, language = getTypeLanguage()) =>
  (language === 'en' ? TYPE_ABBREVIATIONS_EN : TYPE_ABBREVIATIONS)[type] ?? type.slice(0, 3).toUpperCase();

// Componente que mostra nomes de tipos chama useTypeLanguage(): assim ele renderiza de novo quando o idioma muda.
export { useTypeLanguage };

export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

// "HP" fica em inglês por pedido do usuário (2026-12-02); os demais seguem as siglas dos jogos em português.
export const STAT_LABELS = { hp: 'HP', atk: 'Atq', def: 'Def', spa: 'AtqE', spd: 'DefE', spe: 'Vel' };
export const STAT_NAMES = {
  hp: 'HP',
  atk: 'Ataque',
  def: 'Defesa',
  spa: 'Ataque Especial',
  spd: 'Defesa Especial',
  spe: 'Velocidade',
};

// Nomes da PokéAPI (`stat.name`) para as chaves curtas.
export const POKEAPI_STAT_KEYS = {
  hp: 'hp',
  attack: 'atk',
  defense: 'def',
  'special-attack': 'spa',
  'special-defense': 'spd',
  speed: 'spe',
};

export const DAMAGE_CLASS_LABELS = { physical: 'Físico', special: 'Especial', status: 'Status' };

/** { atk: 0 } → "0 Atq": os atributos presentes no objeto, na ordem dos jogos (IVs fora do padrão). */
export const formatStatLine = (values) =>
  STAT_KEYS.filter((key) => values?.[key] != null).map((key) => `${values[key]} ${STAT_LABELS[key]}`).join(' / ');

/** "252 AtqE / 4 DefE / 252 Vel": só os atributos com EVs; sem nenhum, "Sem EVs". */
export function formatEvSpread(evs) {
  const line = formatStatLine(Object.fromEntries(STAT_KEYS.filter((key) => Number(evs?.[key]) > 0).map((key) => [key, evs[key]])));
  return line || 'Sem EVs';
}
