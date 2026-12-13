import { memo, useState } from 'react';
import { useSpriteSource } from '../../hooks/useSpriteSource';
import { measureSpriteBounds } from '../../utils/spriteFit';
import { boardSpriteSources, boardSpriteScale } from '../../utils/favoritesBoard';

/**
 * Sprite de um espaço do quadro, recortado nos pixels opacos e centrado em uma caixa de `size` px. A pixel art amplia
 * por inteiro e só reduz quando não cabe; o HOME ocupa a caixa. Quando uma fonte falha, tenta a seguinte de
 * boardSpriteSources (HOME → pixel art; shiny → normal).
 */
function BoardSprite({ id, style, size, shiny = false, alt = '' }) {
  const sources = boardSpriteSources(id, style, shiny);
  const sourcesKey = sources.map((source) => source.src).join('|');
  const [step, setStep] = useState({ key: sourcesKey, index: 0 });
  const index = step.key === sourcesKey ? step.index : 0;
  const current = sources[index];
  const [src, fallBack] = useSpriteSource(current?.src);
  const [measured, setMeasured] = useState(null);
  const crop = measured?.src === src ? measured.box : null;

  // Todas as tentativas da fonte atual falharam: passa para a próxima.
  if (!src && index + 1 < sources.length) {
    setStep({ key: sourcesKey, index: index + 1 });
    return null;
  }
  if (!src) return null;
  const scale = crop ? boardSpriteScale(crop, size, current.pixel) : 0;
  return (
    <span className="relative block overflow-hidden" style={{ width: size, height: size }}>
      <img
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        decoding="async"
        loading="lazy"
        onLoad={(event) => {
          const image = event.currentTarget;
          setMeasured({ src, box: measureSpriteBounds(image) ?? { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight, width: image.naturalWidth, height: image.naturalHeight } });
        }}
        onError={fallBack}
        className={`absolute max-w-none ${current.pixel ? '[image-rendering:pixelated]' : ''} ${crop ? '' : 'opacity-0'}`}
        style={crop ? {
          width: crop.width * scale,
          height: crop.height * scale,
          left: (size - crop.w * scale) / 2 - crop.x * scale,
          top: (size - crop.h * scale) / 2 - crop.y * scale,
        } : { left: 0, top: 0, width: size, height: size }}
      />
    </span>
  );
}

export default memo(BoardSprite);
