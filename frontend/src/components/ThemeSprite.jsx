import { memo, useState } from 'react';
import { SPRITES_BASE } from '../services/sprites';
import { themeSpriteUrl } from '../theme/themes';

/*
  O Pokémon de um tema, onde quer que apareça: a URL sai do campo `sprite` de THEMES, nunca de um id fixo aqui. A imagem
  fica em uma caixa fixa (object-fit: contain), então nada se mexe ao carregar ou falhar. Se ela falhar (404, rede),
  entra a silhueta neutra com "?" no tom secundário do tema, do mesmo tamanho.
*/
function ThemeSprite({ theme, size = 48, className = '' }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center ${className}`}>
      {failed ? (
        <span
          data-sprite-fallback
          style={box}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink/10 font-serif text-xl font-bold leading-none text-[var(--secondary-icon)]"
        >
          ?
        </span>
      ) : (
        <img
          src={themeSpriteUrl(theme, SPRITES_BASE)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          style={{ ...box, imageRendering: 'pixelated' }}
          className="shrink-0 object-contain"
        />
      )}
    </span>
  );
}

export default memo(ThemeSprite);
