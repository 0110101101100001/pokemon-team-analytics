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
export const SHORT_MESSAGE = 'Quem você está chamando de baixinho?!';
export const GOTCHA_KO = 'Gotcha! Nocaute em um golpe.';
export const NOT_FOUND_TITLE = '404. Mas funciona na minha máquina.';
export const teamFullMessage = (size) => `Stack overflow! O time já tem ${size} Pokémon.`;
export const scienceMessage = (name, slot) => `${name} na comparação (${slot}). Pela ciência.`;

// Falas na ficha, pela espécie: o texto, ou { text, icon } com uma imagem de public/sprites/temas/ ao lado (petals:
// as pétalas da Gracídea, desenhadas).
const SPACE = 'Espaço! Espaço! Eu tô no espaço!';
export const SHEET_QUOTES = {
  pidgey: 'I’m stupid.',
  deoxys: SPACE,
  minior: SPACE,
  celesteela: SPACE,
  rayquaza: SPACE,
  slowpoke: 'Eu NÃO sou um idiota!',
  jigglypuff: 'Poyo!',
  ditto: 'Habilidade de cópia!',
  porygon: 'Hello, world!',
  rotom: 'Já tentou desligar e ligar de novo?',
  kyurem: 'Polimerização!',
  // Portal: o bolo.
  alcremie: 'O bolo é uma mentira.',
  // Dark Souls: o Solaire.
  solrock: 'Louvado seja o Sol!',
  // Hollow Knight: a Hornet.
  vespiquen: 'Shaw!',
  // Zelda: as Cucco, com a galinha do Ocarina of Time ao lado.
  torchic: { text: 'Não bata nas galinhas.', icon: 'cucco.webp', pixel: true },
  // Fullmetal Alchemist: a troca equivalente. O Sketch some quando copia o golpe.
  smeargle: 'Para obter algo, é preciso perder algo de igual valor.',
  // Dark Souls: o Abismo, de onde nem o Artorias voltou inteiro.
  darkrai: 'Nem o Artorias voltou inteiro do Abismo.',
  // Persona 5: o Morgana mandando dormir, o cartão dos Ladrões Fantasmas e o elogio ao Joker.
  meowth: 'Já está tarde. Vamos dormir.',
  persian: 'Já está tarde. Vamos dormir.',
  meowstic: 'Já está tarde. Vamos dormir.',
  purrloin: 'Tomaremos o seu coração.',
  liepard: 'Tomaremos o seu coração.',
  zorua: 'Looking cool, Joker!',
  // Pelo número na Pokédex: o 44 do Smooth Operator (F1) e o 505 do Arctic Monkeys.
  gloom: 'Smooth Operator.',
  watchog: 'I’m going back to 505.',
  // Dark Souls: a mensagem no chão mais famosa.
  diglett: 'Tente dedo, mas buraco.',
  // Zelda: a lua do Majora's Mask, a Navi e a Grande Árvore Deku (quase).
  lunatone: 'Você tem 3 dias.',
  cutiefly: 'Ei! Escuta!',
  trevenant: 'A Grande Árvore Deku… opa, confundi.',
  // Zelda: as canções da ocarina, o Majora's Mask, o Tingle, Lon Lon, rupias, Like Like, Hestu, Kass, Ganon,
  // Octorok, Keese e os Goron.
  yamask: 'Você teve um destino terrível, não teve?',
  dialga: 'Toque a Canção do Tempo.',
  castform: 'Toque a Canção das Tempestades.',
  ponyta: 'Toque a Canção da Epona.',
  drifloon: 'Tingle, Tingle, Kooloo-Limpah!',
  miltank: 'Leite Lon Lon, direto do rancho.',
  carbink: 'Você ganhou 20 rupias!',
  swalot: 'Cuidado, ele come o escudo.',
  ludicolo: 'Shaka-shaka!',
  chatot: 'O Kass tem uma música para isso.',
  tepig: 'Um dia eu viro Ganon.',
  octillery: 'Octorok.',
  zubat: 'Keese.',
  golem: 'Irmão Goron! Quer uma rocha?',
  // Hollow Knight: a Myla cantando na mina.
  drilbur: 'Cava, cava, cava…',
  // Dark Souls.
  machamp: 'Git gud.',
  // Hollow Knight: os Senhores Louva-a-Deus e a Radiância.
  scyther: 'Os Senhores Louva-a-Deus fazem uma reverência.',
  kleavor: 'Os Senhores Louva-a-Deus fazem uma reverência.',
  volcarona: 'A luz esquecida volta a brilhar.',
  // Kirby.
  tinkaton: 'O Rei Dedede pediu o martelo de volta.',
  // Os favoritos do dev.
  mudkip: 'Ouvi dizer que você gosta de Mudkip.',
  swampert: 'Inicial favorito do dev.',
  shaymin: { text: 'Obrigado por existir.', petals: true },
  shellos: 'Rosa ou azul? Leste ou oeste? Os dois, né?',
  gastrodon: 'Rosa ou azul? Leste ou oeste? Os dois, né?',
  // Recados do dev para os Pokémon dos outros temas.
  zoroark: 'Pokémon de twink.',
  wailord: 'Por que isso é teu bicho favorito?',
  haxorus: 'Não, você não precisa de 31 em ataque especial.',
  empoleon: 'Mlk indeciso, não sei nem em que Pokémon boto esse texto.',
};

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
