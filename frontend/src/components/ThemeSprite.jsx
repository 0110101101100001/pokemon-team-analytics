import { memo, useState } from 'react';
import { SPRITES_BASE } from '../services/sprites';
import { themeSpriteSources } from '../theme/themes';

/*
  O Pokémon (ou o Digimon) de um tema, onde quer que apareça: as URLs saem do campo `sprite` de THEMES, nunca de um
  id fixo aqui. Cada imagem fica numa caixa fixa (object-fit: contain), então nada se mexe ao carregar ou falhar.
  Se a imagem falhar (404, arquivo local ainda não enviado, rede), entra a silhueta neutra com "?" no tom secundário
  do tema, do mesmo tamanho.
*/
function SpriteImage({ src, pixelated, width, height }) {
  const [failed, setFailed] = useState(false);
  const box = { width, height };
  if (failed) {
    return (
      <span
        data-sprite-fallback
        style={box}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink/10 font-serif text-xl font-bold leading-none text-[var(--secondary-icon)]"
      >
        ?
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ ...box, imageRendering: pixelated ? 'pixelated' : 'auto' }}
      className="shrink-0 object-contain"
    />
  );
}

function ThemeSprite({ theme, size = 48, className = '' }) {
  const { srcs, pixelated, aspect } = themeSpriteSources(theme, SPRITES_BASE);
  // Vários sprites dividem a largura lado a lado; uma imagem larga (os três iniciais de Ventos e Ondas numa só)
  // fica um pouco mais baixa, com a largura da proporção dela. Caixa fixa nos dois casos.
  const height = srcs.length > 1 || aspect > 1 ? Math.round(size * 0.8) : size;
  const width = Math.round(height * aspect);
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center ${className}`}>
      {srcs.map((src) => <SpriteImage key={src} src={src} pixelated={pixelated} width={width} height={height} />)}
    </span>
  );
}

export default memo(ThemeSprite);
