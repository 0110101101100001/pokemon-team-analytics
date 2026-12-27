import { createLocalStore } from '../utils/localStore';

/*
  Sons dos temas, gerados no navegador (nenhum arquivo): um por tema, ao favoritar. Desligados por padrão e guardados neste
  navegador; o interruptor "Sons do tema" (Aparência) só aparece nos temas de THEME_SOUNDS.
*/
const soundStore = createLocalStore({
  key: 'smearglepedia-theme-sound',
  parse: (stored) => stored === 'on',
  serialize: (next) => (next ? 'on' : null),
  fallback: false,
});
export const setThemeSound = soundStore.set;
export const useThemeSound = soundStore.useValue;

let audio = null;
/** O contexto de áudio, criado no primeiro som (depois de um clique, como o navegador exige). Null sem Web Audio. */
function audioContext() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  audio ??= new AudioContext();
  audio.resume?.();
  return audio;
}

// Acordes graves, em hertz: o Rocky fala em notas, não em palavras.
const CHORDS = [
  [196, 246.94, 293.66],
  [174.61, 220, 261.63],
  [220, 277.18, 329.63],
];
const CHORD_SECONDS = 0.7;
let turn = 0;

/** Devoradores de Estrelas: o próximo acorde do Rocky. */
export function playChord() {
  const context = audioContext();
  if (!context) return;
  const start = context.currentTime + 0.01;
  const volume = context.createGain();
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(0.12, start + 0.03);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + CHORD_SECONDS);
  volume.connect(context.destination);
  CHORDS[turn % CHORDS.length].forEach((frequency, index) => {
    const note = context.createOscillator();
    note.type = 'triangle';
    note.frequency.value = frequency;
    note.connect(volume);
    // Entram uma atrás da outra, como um dedilhado.
    note.start(start + index * 0.05);
    note.stop(start + CHORD_SECONDS);
  });
  turn += 1;
}

// O passo: dois toques juntos e um depois, em segundos, com o volume de cada um.
const TAPS = [[0, 0.16], [0.11, 0.1], [0.3, 0.2]];
const TAP_SECONDS = 0.05;

/** Noites Brancas: três toques de sapateado do Mr. Rime (ruído curto, filtrado para soar como metal na madeira). */
export function playTaps() {
  const context = audioContext();
  if (!context) return;
  const noise = context.createBuffer(1, Math.ceil(context.sampleRate * TAP_SECONDS), context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  const start = context.currentTime + 0.01;
  TAPS.forEach(([at, level]) => {
    const tap = context.createBufferSource();
    tap.buffer = noise;
    const tone = context.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.value = 2400;
    const volume = context.createGain();
    volume.gain.setValueAtTime(level, start + at);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + at + TAP_SECONDS);
    tap.connect(tone).connect(volume).connect(context.destination);
    tap.start(start + at);
  });
}

// Duas vezes duas batidas, em segundos e com o volume de cada uma; e mais uma, porque às vezes são cinco.
const KNOCKS = [[0, 0.5], [0.15, 0.4], [0.46, 0.5], [0.61, 0.4], [1.2, 0.6]];
const KNOCK_SECONDS = 0.16;

/** Memórias do Subsolo: alguém bate por baixo do assoalho (um tom grave que cai rápido). */
export function playKnocks() {
  const context = audioContext();
  if (!context) return;
  const start = context.currentTime + 0.01;
  KNOCKS.forEach(([at, level]) => {
    const knock = context.createOscillator();
    knock.frequency.setValueAtTime(170, start + at);
    knock.frequency.exponentialRampToValueAtTime(62, start + at + 0.07);
    const volume = context.createGain();
    volume.gain.setValueAtTime(level, start + at);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + at + KNOCK_SECONDS);
    knock.connect(volume).connect(context.destination);
    knock.start(start + at);
    knock.stop(start + at + KNOCK_SECONDS);
  });
}

// O sino da porta: duas notas, em hertz, cada uma com um harmônico desafinado (o que faz soar como metal).
const BELL = [[1318.5, 0], [1046.5, 0.24]];
const BELL_SECONDS = 0.8;

/** Antes que o Café Esfrie: o sino que toca quando alguém entra no café. */
export function playBell() {
  const context = audioContext();
  if (!context) return;
  const start = context.currentTime + 0.01;
  BELL.forEach(([frequency, at]) => {
    [[1, 0.1], [2.76, 0.03]].forEach(([ratio, level]) => {
      const note = context.createOscillator();
      note.frequency.value = frequency * ratio;
      const volume = context.createGain();
      volume.gain.setValueAtTime(level, start + at);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + at + BELL_SECONDS);
      note.connect(volume).connect(context.destination);
      note.start(start + at);
      note.stop(start + at + BELL_SECONDS);
    });
  });
}

// O zumbido da lâmina, em hertz: duas ondas quase iguais, que batem uma contra a outra, e uma oitava acima.
const HUM = [[92, 'sawtooth', 0.5], [93.6, 'sawtooth', 0.5], [184, 'sine', 0.7]];
const HUM_SECONDS = 0.95;

/** Dia de Star Wars: o sabre acende (o tom sobe rápido) e zumbe um instante. */
export function playIgnition() {
  const context = audioContext();
  if (!context) return;
  const start = context.currentTime + 0.01;
  const volume = context.createGain();
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(0.13, start + 0.09);
  volume.gain.setValueAtTime(0.13, start + 0.45);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + HUM_SECONDS);
  // Sem os agudos da onda serrilhada, sobra o zumbido.
  const muffle = context.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.setValueAtTime(2400, start);
  muffle.frequency.exponentialRampToValueAtTime(520, start + 0.3);
  volume.connect(muffle).connect(context.destination);
  HUM.forEach(([frequency, type, level]) => {
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(frequency * 0.45, start);
    wave.frequency.exponentialRampToValueAtTime(frequency * 1.18, start + 0.14);
    wave.frequency.exponentialRampToValueAtTime(frequency, start + 0.32);
    const share = context.createGain();
    share.gain.value = level;
    wave.connect(share).connect(volume);
    wave.start(start);
    wave.stop(start + HUM_SECONDS);
  });
}

// A campainha do telefone de disco: o badalo bate em dois sinos, um de cada vez, em dois toques curtos.
const RING_BELLS = [1510, 1890];
const RING_BURSTS = [0, 0.62];
const RING_STRIKES = 9;
const RING_STEP = 0.046;

/** Halloween: o telefone toca duas vezes. Não atenda. */
export function playRing() {
  const context = audioContext();
  if (!context) return;
  const start = context.currentTime + 0.01;
  RING_BURSTS.forEach((burst) => {
    for (let strike = 0; strike < RING_STRIKES; strike += 1) {
      const at = start + burst + strike * RING_STEP;
      const bell = context.createOscillator();
      bell.frequency.value = RING_BELLS[strike % RING_BELLS.length];
      const volume = context.createGain();
      volume.gain.setValueAtTime(0.06, at);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      bell.connect(volume).connect(context.destination);
      bell.start(at);
      bell.stop(at + 0.14);
    }
  });
}

export const THEME_SOUNDS = {
  nickit: { play: playChord, description: 'Um acorde curto ao favoritar. Só neste aparelho.' },
  serperior: { play: playIgnition, description: 'O sabre acende ao favoritar. Só neste aparelho.' },
  eevee: { play: playBell, description: 'O sino da porta do café ao favoritar. Só neste aparelho.' },
  chandelure: { play: playKnocks, description: 'Batidas no assoalho ao favoritar. Só neste aparelho.' },
  mimikyu: { play: playRing, description: 'O telefone toca ao favoritar. Só neste aparelho.' },
  'mr-rime': { play: playTaps, description: 'Três toques de sapateado ao favoritar. Só neste aparelho.' },
};
