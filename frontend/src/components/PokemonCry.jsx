import { memo } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useCryPlayer } from '../hooks/useCryPlayer';

const WAVE_DELAYS_MS = [0, 160, 320, 480];

/** `iconOnly`: só o ícone, em um quadrado de 36px (cabeçalho da ficha); tocando, o anel pulsa em volta. */
function PokemonCry({ pokemonId, criesUrl, label = 'Ouvir cry', iconOnly = false, className = '' }) {
  const { src, status, play } = useCryPlayer({ criesUrl, pokemonId });

  const playing = status === 'playing';
  const failed = status === 'error';
  const Icon = failed ? VolumeX : Volume2;

  return (
    <button
      type="button"
      onClick={play}
      disabled={!src}
      aria-label={failed ? `${label} (indisponível, tentar novamente)` : label}
      title={failed ? 'Cry indisponível' : label}
      className={`relative inline-flex items-center justify-center gap-2 h-9 ${iconOnly ? 'w-9' : 'pl-2.5 pr-3'} rounded-sm border-[1.5px] transition-[border-color,box-shadow,color,background-color] duration-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
        playing
          ? 'border-ink/70 bg-accent text-ink shadow-hard-sm'
          : 'border-ink/25 bg-surface text-ink-soft hover:border-ink/60 hover:text-ink hover:shadow-hard-sm'
      } ${className}`}
    >
      {playing && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-sm border border-accent animate-cry-ring motion-reduce:animate-none"
        />
      )}
      <Icon className="w-4 h-4 shrink-0" />
      {/* Parado, o botão diz o que faz; tocando, as barras mostram o som. */}
      {iconOnly ? null : playing ? (
        <span aria-hidden="true" className="flex items-center gap-[3px] h-3.5">
          {WAVE_DELAYS_MS.map((delay) => (
            <span
              key={delay}
              className="w-[3px] h-full rounded-sm bg-current animate-cry-wave motion-reduce:animate-none"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      ) : (
        <span aria-hidden="true" className="font-reading text-xs font-bold">{failed ? 'Sem cry' : 'Cry'}</span>
      )}
    </button>
  );
}

export default memo(PokemonCry);
