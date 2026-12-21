import { readTheme, useActiveTheme } from './activeTheme';

/*
  Referências do tema de aniversário (Heracross): coisas que o dev gosta. Valem só com esse tema ativo, em qualquer
  dia; os textos ficam todos aqui. Cada uma troca o texto normal por uma versão com a referência (não soma frases).
  - Hollow Knight: banco ao salvar um time, preceitos do Zote nas buscas vazias, lumimoscas (ThemeFx).
  - Zelda: "Você obteve…" ao favoritar ou pôr no time, "É perigoso ir sozinho!" no time vazio e várias falas na
    ficha (as canções da ocarina, o Tingle, Lon Lon, os Goron...).
  - Charles Leclerc: o 16 no card do Pidgey e o "I'm stupid" na ficha, bandeira na pole (ordem por Velocidade),
    "Box, box!" na troca do esboço, "We are checking…", "Plano A/B" e "Must be the water" na calculadora.
  - Dark Souls: "VOCÊ MORREU" no erro de carregamento, o Abismo no Darkrai e o Solaire no Solrock.
  - Fullmetal Alchemist: "Quem você está chamando de baixinho?!" na escala de altura.
  - Portal 2: o Núcleo do Espaço nos Pokémon do espaço, o Wheatley no Slowpoke, "Para a ciência" na comparação.
  - Red Dead Redemption 2: o Dutch, o Tio e o cavalo em algumas fichas (Cacturne, Honchkrow, Bisharp...).
  - Roleta: "Let's go gambling!" antes do primeiro giro.
  - Kirby: "Poyo!" no Jigglypuff, a habilidade de cópia no Ditto.
  - Yu-Gi-Oh! GX: "Gotcha!" no OHKO garantido, "Polimerização!" no Kyurem.
  - Programação: "Hello, world!" no Porygon, o Rotom do suporte técnico, a 404, o commit da build e o time cheio.
  - Persona 5: o Morgana nos gatos, o cartão dos Ladrões Fantasmas na Purrloin e o Joker no Zorua.
  - Os favoritos do dev: Swampert, Mudkip, Shaymin (com pétalas na fala), Shellos e Gastrodon.
  - E o próprio Heracross, o aniversariante: a máscara do Cavaleiro no card e, na ficha, uma entrada do Diário do
    Caçador (Hollow Knight).
*/

export const BIRTHDAY_THEME = 'heracross';

/** O tema de aniversário está ativo agora (fora do React: avisos, cliques). */
export const isBirthdayTheme = () => readTheme() === BIRTHDAY_THEME;

/** O mesmo, como hook: troca na hora em que o tema muda. */
export const useBirthdayTheme = () => useActiveTheme() === BIRTHDAY_THEME;

// Alguns dos 57 preceitos do Zote, o Poderoso: conselhos inúteis, ditos com toda a convicção.
export const ZOTE_PRECEPTS = [
  [1, 'Sempre vença suas batalhas. Perder não rende nada e não ensina nada.'],
  [3, 'Sempre esteja descansado. Quanto mais você descansa, mais forte fica.'],
  [4, 'Esqueça o seu passado. Pense em outra coisa, como o futuro. Ou comida.'],
  [5, 'Força vence força. O oponente é forte? Use ainda mais força.'],
  [8, 'Viaje sozinho. Ninguém é leal o tempo todo.'],
  [10, 'Mantenha sua arma afiada. Assim fica muito mais fácil cortar as coisas.'],
  [13, 'Nunca tenha medo. O medo só atrapalha.'],
  [15, 'Um inimigo, um golpe. Mais que isso é desperdício.'],
  [16, 'Não hesite.'],
  [17, 'Acredite na sua força.'],
];

/** Um preceito ao acaso: { number, text }. */
export function randomPrecept(random = Math.random) {
  const [number, text] = ZOTE_PRECEPTS[Math.floor(random() * ZOTE_PRECEPTS.length)];
  return { number, text };
}

// Estados vazios de busca (copy/states.js) que ganham um preceito. Erro e 404 ficam de fora.
export const PRECEPT_STATES = new Set([
  'pokedexSearch', 'favorites', 'history', 'teams', 'builds', 'buildsFiltered', 'dexSearch', 'league', 'moves',
  'contest', 'specialMoves', 'abilities', 'items', 'berries', 'machines', 'megas', 'gmax',
]);

/** Zelda: o aviso de quem entra nos favoritos ou no time (`slot`, "1/6"). */
export const obtainedMessage = (name, slot) => (slot ? `Você obteve ${name}! (${slot})` : `Você obteve ${name}!`);

export const BENCH_MESSAGE = 'Time salvo no banco.';
export const COMMIT_MESSAGE = 'git commit -m "build salva"';
export const BOX_MESSAGE = 'Box, box!';
export const ALONE_MESSAGE = 'É perigoso ir sozinho! Leve isto.';
export const DEATH_TITLE = 'VOCÊ MORREU';
export const CHECKING_MESSAGE = 'We are checking…';
export const WATER_MESSAGE = 'Must be the water.';
export const ROULETTE_IDLE_MESSAGE = 'Let’s go gambling!';
export const SHORT_MESSAGE = 'Quem você está chamando de baixinho?!';
const SURE_OHKO = 'OHKO garantido';
/** O veredito com o "Gotcha!" no lugar do OHKO garantido, mantendo as observações (hazards, Sturdy); senão, o mesmo. */
export const gotchaKnockout = (text) => (text.startsWith(SURE_OHKO) ? `Gotcha! Nocaute em um golpe${text.slice(SURE_OHKO.length)}` : text);
export const NOT_FOUND_TITLE = '404. Mas funciona na minha máquina.';
export const teamFullMessage = (size) => `Stack overflow! O time já tem ${size} Pokémon.`;
export const scienceMessage = (name, slot) => `${name} na comparação (${slot}). Pela ciência.`;

// As falas da ficha (SHEET_QUOTES) ficam em ./sheetQuotes, que só a ficha carrega.

// O aniversariante: o Heracross, um inseto, ganha a sua entrada no Diário do Caçador.
export const BIRTHDAY_SPECIES = 'heracross';
export const BIRTHDAY_ID = 214;
export const BIRTHDAY_NOTE = 'Faz aniversário em 9 de outubro';
// Na voz do Caçador do Hollow Knight: a presa descrita pelo que vale na luta.
export const HUNTER_NOTE = 'Ergue cem vezes o próprio peso. Hoje não caço esse, é aniversário dele.';

/*
  Enfeites nos cards da Pokédex, pelo número (o CSS do tema mostra; fora dele não aparecem). Um por card:
  - note: legenda curta embaixo do sprite (mono: em fonte de código)
  - mimic: o baú-mímico do Dark Souls, que "morde" quando o mouse passa
  - number: o "Nº 0000" troca por este texto (tone: korok, verde; code, fonte de código; sem tone,
    dourado)
*/
export const CARD_REFS = {
  42: { number: '42', tone: 'code' }, // Golbat, a resposta para tudo
  127: { number: '127.0.0.1', tone: 'code' }, // Pinsir, o localhost
  200: { number: '200 OK', tone: 'code' }, // Misdreavus
  404: { number: '404 Não encontrado', tone: 'code' }, // Luxio
  418: { number: '418 Sou um bule', tone: 'code' }, // Buizel, o código HTTP de piada
  500: { number: '500 Erro interno', tone: 'code' }, // Emboar
  595: { note: '// TODO: corrigir esse bug', mono: true }, // Joltik
  722: { number: 'Yahaha!', tone: 'korok' }, // Rowlet, a folha na cabeça de Korok
  777: { number: 'Jackpot!' }, // Togedemaru
  999: { mimic: true }, // Gimmighoul, o baú
};

// Abaixo disto (em metros), o Pokémon reclama da altura na escala da ficha.
export const SHORT_LIMIT_M = 1;

// O Pidgey é o nº 16 da Pokédex, o número do Leclerc.
export const RACE_NUMBER_ID = 16;
