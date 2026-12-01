import { useCallback, useEffect, useRef, useState } from 'react';

const CRIES_BASE = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest';
const CRY_VOLUME = 0.5;

function releaseAudio(audio) {
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
}

/**
 * Toca o cry de um Pokémon: { src, status ('idle' | 'playing' | 'error'), play }. O áudio é criado no primeiro
 * toque e liberado ao trocar de Pokémon; uma falha deixa tentar de novo.
 */
export function useCryPlayer({ criesUrl, pokemonId }) {
  const src = criesUrl ?? (pokemonId ? `${CRIES_BASE}/${pokemonId}.ogg` : null);
  const audioRef = useRef(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    setStatus('idle');
    return () => {
      if (audioRef.current) releaseAudio(audioRef.current);
      audioRef.current = null;
    };
  }, [src]);

  const play = useCallback(() => {
    if (!src) return;
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(src);
      audio.volume = CRY_VOLUME;
      audio.onended = () => setStatus('idle');
      audio.onerror = () => {
        releaseAudio(audio);
        audioRef.current = null;
        setStatus('error');
      };
      audioRef.current = audio;
    }
    audio.currentTime = 0;
    audio.play()
      .then(() => setStatus('playing'))
      .catch((err) => { if (err.name !== 'AbortError') setStatus('error'); });
  }, [src]);

  return { src, status, play };
}
