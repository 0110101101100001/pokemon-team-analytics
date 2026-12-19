import { Backpack, BookOpen, Calculator, Dices, Disc3, Grid3x3, LayoutGrid, Library, Fingerprint, Medal, Swords, Trophy } from 'lucide-react';
import { formatHash, parseHash } from './hashRoute';

// `pigment` é a tinta da seção: pinta a pincelada da aba ativa e a mancha do header.
// `title` e `description` (opcionais) vão para o <title> e a meta description quando a aba está aberta.
export const SECTIONS = [
  { id: 'pokedex', path: 'pokedex', label: 'Pokédex', shortLabel: 'Pokédex', icon: BookOpen, pigment: '#A4C294' },
  { id: 'moves', path: 'golpes', label: 'Golpes', shortLabel: 'Golpes', icon: Disc3, pigment: '#F2D27A' },
  { id: 'abilities', path: 'habilidades', label: 'Habilidades', shortLabel: 'Habilid.', icon: Fingerprint, pigment: '#E89A8A' },
  { id: 'items', path: 'itens', label: 'Itens', shortLabel: 'Itens', icon: Backpack, pigment: '#F0B37E' },
  { id: 'teamBuilder', path: 'times', label: 'Times', shortLabel: 'Times', icon: Swords, pigment: '#BFA2F2' },
  { id: 'damageCalculator', path: 'calculadora', label: 'Calculadora', shortLabel: 'Calc.', icon: Calculator, pigment: '#8FD6E8' },
  { id: 'trainers', path: 'treinadores', label: 'Liga', shortLabel: 'Liga', icon: Medal, pigment: '#F28FB8' },
  {
    id: 'champions',
    path: 'champions',
    label: 'Champions',
    shortLabel: 'Champions',
    icon: Trophy,
    pigment: '#E8C46A',
    title: 'Pokémon Champions',
    description: 'Meta do Pokémon Champions: ranking de uso, Megas, pares, itens, habilidades e times de torneio por formato.',
    // A página inicial da conta é validada no banco (user_settings_home_section): o Champions fica fora da lista.
    homeOption: false,
  },
  {
    id: 'types',
    path: 'tipos',
    label: 'Tipos',
    shortLabel: 'Tipos',
    icon: Grid3x3,
    pigment: '#93AEE6',
    title: 'Tabela de tipos',
    description: 'Tabela de tipos Pokémon interativa: matriz 18×18 de efetividade, resumo de cada tipo e calculadora de defesa para tipo duplo.',
  },
  {
    id: 'roulette',
    path: 'roleta',
    label: 'Roleta',
    shortLabel: 'Roleta',
    icon: Dices,
    pigment: '#9CD3B0',
    title: 'Roleta de Pokémon e tipos',
    description: 'Roleta de Pokémon e de tipos: sorteie com filtros de Pokédex regional, rota, geração, tipo e raridade, ou com os Pokémon que você escolher.',
    // A página inicial da conta é validada no banco (user_settings_home_section): a roleta fica fora da lista.
    homeOption: false,
  },
  {
    id: 'favoritesBoard',
    path: 'quadro',
    label: 'Quadro de favoritos',
    shortLabel: 'Quadro',
    icon: LayoutGrid,
    pigment: '#E8B4D8',
    title: 'Quadro de favoritos',
    description: 'Quadro de Pokémon favoritos por tipo e geração, com time e categorias, para baixar como imagem.',
    // Mesmo motivo da roleta: o CHECK de user_settings_home_section não conhece esta aba.
    homeOption: false,
  },
];

export const DEFAULT_SECTION = SECTIONS[0];

// Termo vindo da busca do site (`#/golpes?busca=thunderbolt`): a seção filtra por ele e o tira do endereço.
export const SEARCH_PARAM = 'busca';

// Seções que desenham filtros no header (HeaderToolbar). Enquanto o código delas carrega, o header ainda não tem os
// filtros: a reserva de altura espera por eles, para a página não descer quando chegam.
export const TOOLBAR_SECTIONS = new Set(['pokedex', 'moves', 'abilities', 'items', 'trainers']);

/**
 * Abas agrupadas sob "Referência" no menu do header (do sm em diante), para os rótulos não se
 * espremerem; no celular, a grade de ícones mostra todas. A ordem do grupo é a de SECTIONS.
 */
export const REFERENCE_GROUP = {
  id: 'reference',
  label: 'Referência',
  icon: Library,
  sectionIds: ['teamBuilder', 'damageCalculator', 'trainers', 'champions', 'types', 'roulette', 'favoritesBoard'],
};

// Caminhos antigos que ainda chegam por links salvos: o endereço é trocado pelo novo (sem entrada no histórico).
export const LEGACY_PATHS = { movimentos: 'golpes' };

/** O hash com o caminho antigo trocado pelo novo (resto do caminho e parâmetros intactos), ou null se já é atual. */
export function legacyRedirect(hash) {
  const { segments, params } = parseHash(hash);
  const target = LEGACY_PATHS[segments[0]];
  return target ? formatHash([target, ...segments.slice(1)], params) : null;
}

export const sectionFromPath = (path) =>
  SECTIONS.find((section) => section.path === (LEGACY_PATHS[path] ?? path)) ?? DEFAULT_SECTION;

export const sectionHref = (section) => `#/${section.path}`;

const CALCULATOR = SECTIONS.find((section) => section.id === 'damageCalculator');
const TRAINER_SEGMENT = 'treinador';
export const CALCULATOR_HREF = sectionHref(CALCULATOR);

/** Calculadora com o time de uma batalha da Liga no lado do oponente (`#/calculadora/treinador/<card_id>`). */
export const calculatorTrainerHref = (battleId) => `${CALCULATOR_HREF}/${TRAINER_SEGMENT}/${encodeURIComponent(battleId)}`;

/** card_id pedido no endereço da calculadora, ou null. */
export function trainerBattleFromHash(hash = window.location.hash) {
  const [section, segment, id] = parseHash(hash).segments;
  if (section !== CALCULATOR.path || segment !== TRAINER_SEGMENT || !id) return null;
  return id;
}

const TRAINERS = SECTIONS.find((section) => section.id === 'trainers');

/** Ficha de um treinador na Liga (`#/treinadores/<trainer_slug>`). */
export const trainerHref = (slug) => formatHash([TRAINERS.path, slug]);
