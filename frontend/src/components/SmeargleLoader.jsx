import { animatedSpriteUrl, thumbnailSpriteUrl } from '../services/api';
import { useReducedMotion } from '../hooks/useReducedMotion';

const SMEARGLE_ID = 235;

/**
 * Carregamento: o Smeargle animado e, embaixo, uma barra fina em que um trecho percorre o trilho.
 * Com movimento reduzido, o Smeargle fica parado e a barra, parada e cheia.
 */
export default function SmeargleLoader({ label, className = '' }) {
  const reduceMotion = useReducedMotion();
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-2.5 ${className}`}>
      <img
        src={reduceMotion ? thumbnailSpriteUrl(SMEARGLE_ID) : animatedSpriteUrl(SMEARGLE_ID)}
        alt=""
        width={58}
        height={49}
        decoding="async"
        className="h-[49px] w-[58px] object-contain [image-rendering:pixelated]"
      />
      <span aria-hidden="true" className="block h-1 w-20 overflow-hidden rounded-full bg-ink/10">
        <span className="block h-full w-2/5 animate-loader-sweep rounded-full bg-accent motion-reduce:w-full motion-reduce:animate-none" />
      </span>
      {label && <span className="font-hand text-lg text-muted">{label}</span>}
    </div>
  );
}

/**
 * Carregamento da ficha: o sprite parado do Smeargle em um balanço de dois quadros, como uma animação de jogo antigo.
 * Com movimento reduzido, fica parado.
 */
export function SmeargleSway({ label, className = '' }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-1 ${className}`}>
      <img
        src={thumbnailSpriteUrl(SMEARGLE_ID)}
        alt=""
        width={96}
        height={96}
        decoding="async"
        className="smeargle-sway h-24 w-24 [image-rendering:pixelated]"
      />
      {label && <span className="font-reading text-sm text-muted">{label}</span>}
    </div>
  );
}
