import { createLocalStore } from '../utils/localStore';
import { readTheme, useActiveTheme } from './activeTheme';

/*
  Devoradores de Estrelas (Project Hail Mary) no tema do Nickit, março: textos, sons e a visão infravermelha. Como no
  aniversário (./birthday), valem só com o tema ativo e trocam o texto normal, sem somar frases.
  - O Rocky fala nas buscas sem resultado, ao favoritar, ao pôr no time e ao salvar uma build.
  - A 404 é a pergunta que o computador da nave faz no começo do livro.
  - As falas da ficha ficam em ./sheetQuotes, que só a ficha carrega.
  Sem spoiler: só o começo do livro e o que os trailers mostram.
*/

export const PETROVA_THEME = 'nickit';

/** O tema está ativo agora (fora do React: avisos, cliques). */
export const isPetrovaTheme = () => readTheme() === PETROVA_THEME;

/** O mesmo, como hook: troca na hora em que o tema muda. */
export const usePetrovaTheme = () => useActiveTheme() === PETROVA_THEME;

// Buscas e filtros sem resultado (copy/states.js) em que o Rocky fala no lugar da dica. Favoritos, histórico, times e
// builds vazios ficam de fora: ali a dica ensina a usar.
export const ROCKY_STATES = new Set([
  'pokedexSearch', 'dexSearch', 'buildsFiltered', 'league', 'moves', 'contest', 'specialMoves', 'abilities', 'items',
  'berries', 'machines', 'megas', 'gmax',
]);

// Frases curtas, sem artigo, com "pergunta?" no fim.
export const ROCKY_LINES = [
  'Filtro ruim, pergunta?',
  'Procura, procura, procura. Nada. Triste.',
  'Humano esqueceu uma letra, pergunta?',
  'Vazio igual espaço. Tenta outra busca.',
  'Menos filtro, mais Pokémon. Boa ideia, pergunta?',
  'Você procura. Eu observo.',
];

/** Uma fala ao acaso. */
export const randomRockyLine = (random = Math.random) => ROCKY_LINES[Math.floor(random() * ROCKY_LINES.length)];

export const COMPUTER_QUESTION = 'Quanto é dois mais dois?';
export const COMPUTER_NOTE = 'O computador da nave não conhece este endereço.';
export const COMPUTER_ANSWER = 'Quatro';
export const NO_SIGNAL_TITLE = 'Sem sinal da Terra';

export const amazeMessage = (name) => `${name} nos favoritos. Amaze! Amaze! Amaze!`;
export const bumpMessage = (name, slot) => `Fist my bump! ${name} entrou no time (${slot}).`;
// Os eridianos contam em base 6.
export const sixMessage = (size) => `O time já tem ${size} Pokémon. Em eridiano, ${size.toString(6)}.`;
export const goodMessage = 'Build salva. Bom, bom, bom.';

/** Março, o mês do tema: o atalho "Março Sombrio" da Pokédex só aparece nele. */
export const isDarkMonth = (date = new Date()) => date.getMonth() === 2;

/** Visão infravermelha: todos os sprites em vermelho e preto, não só no hover. Desligada por padrão, neste navegador. */
const infraredStore = createLocalStore({
  key: 'smearglepedia-infrared',
  parse: (stored) => stored === 'on',
  serialize: (next) => (next ? 'on' : null),
  fallback: false,
});
export const setInfraredVision = infraredStore.set;
export const useInfraredVision = infraredStore.useValue;

/** Sons do tema (o acorde ao favoritar). Desligados por padrão, neste navegador. */
const soundStore = createLocalStore({
  key: 'smearglepedia-theme-sound',
  parse: (stored) => stored === 'on',
  serialize: (next) => (next ? 'on' : null),
  fallback: false,
});
export const setThemeSound = soundStore.set;
export const useThemeSound = soundStore.useValue;

// Acordes graves, em hertz: o Rocky fala em notas, não em palavras.
const CHORDS = [
  [196, 246.94, 293.66],
  [174.61, 220, 261.63],
  [220, 277.18, 329.63],
];
const CHORD_SECONDS = 0.7;
let audio = null;
let turn = 0;

/** Toca o próximo acorde, gerado no navegador (nenhum arquivo). Sem Web Audio, não faz nada. */
export function playChord() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return;
  audio ??= new AudioContext();
  audio.resume?.();
  const start = audio.currentTime + 0.01;
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(0.12, start + 0.03);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + CHORD_SECONDS);
  volume.connect(audio.destination);
  CHORDS[turn % CHORDS.length].forEach((frequency, index) => {
    const note = audio.createOscillator();
    note.type = 'triangle';
    note.frequency.value = frequency;
    note.connect(volume);
    // Entram uma atrás da outra, como um dedilhado.
    note.start(start + index * 0.05);
    note.stop(start + CHORD_SECONDS);
  });
  turn += 1;
}
