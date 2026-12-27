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

export const THEME_SOUNDS = {
  nickit: { play: playChord, description: 'Um acorde curto ao favoritar. Só neste aparelho.' },
  'mr-rime': { play: playTaps, description: 'Três toques de sapateado ao favoritar. Só neste aparelho.' },
};
