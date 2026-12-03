import { memo, useLayoutEffect, useRef, useState } from 'react';
import { useSpriteSource } from '../hooks/useSpriteSource';
import { cachedSpriteBounds, integerScale, measureSpriteBounds } from '../utils/spriteFit';

// O React 18 não conhece fetchPriority: o atributo vai em minúsculas, como o HTML espera.
const LOADING = { eager: { loading: 'eager', fetchpriority: 'high' }, lazy: { loading: 'lazy' } };

/**
 * Sprite em pixel art, sempre com pixels quadrados: a imagem só aparece no tamanho natural vezes um inteiro (1×, 2×,
 * 3×) ou dividido por um inteiro, nunca em fração, e sempre com image-rendering: pixelated.
 *
 * - `scale`: múltiplo fixo do tamanho natural. Com `natural` (lado do arquivo em px, ex.: 96) o tamanho sai já no
 *   primeiro render; sem ele, o tamanho é lido quando a imagem carrega.
 * - `fit`: lado da caixa (px). O múltiplo é o maior inteiro que cabe nela; a caixa fica reservada enquanto a imagem
 *   carrega, então nada se mexe. Com `crop`, a conta usa só os pixels opacos (a PokéAPI entrega muita margem) e a
 *   imagem é recortada neles; se o canvas não puder ler os pixels, o sprite aparece inteiro.
 * - `onMissing`: o que desenhar quando a CDN e o GitHub falharam. Com `onError`, quem chama cuida da falha e a URL
 *   vai direto, sem a segunda tentativa pelo GitHub.
 */
function Sprite({
  src: requested, alt = '', natural, scale, fit, crop = false, maxScale = 4, priority = false, onMissing = null, onError: handleError,
  className = '', style,
}) {
  const [fallbackSrc, fallBack] = useSpriteSource(requested);
  const src = handleError ? requested : fallbackSrc;
  const onError = handleError ?? fallBack;
  const [box, setBox] = useState(() => (crop ? cachedSpriteBounds(requested) : undefined));
  const [size, setSize] = useState(null);
  const imageRef = useRef(null);

  const read = () => {
    const image = imageRef.current;
    if (!image?.complete || !image.naturalWidth) return;
    if (crop) setBox(measureSpriteBounds(image));
    setSize({ w: image.naturalWidth, h: image.naturalHeight });
  };
  useLayoutEffect(() => {
    if (!size) read();
  });

  if (!src) return onMissing;

  const known = size ?? (natural ? { w: natural, h: natural } : null);
  const content = crop && box ? { w: box.w, h: box.h } : known;
  const factor = scale ?? (fit && content ? integerScale(content, fit, maxScale) : 1);
  const ready = Boolean(content) && (!crop || box !== undefined);
  const image = (
    <img
      ref={imageRef}
      src={src}
      alt={alt}
      crossOrigin={crop ? 'anonymous' : undefined}
      width={known ? known.w * factor : undefined}
      height={known ? known.h * factor : undefined}
      {...LOADING[priority ? 'eager' : 'lazy']}
      decoding="async"
      onLoad={read}
      onError={onError}
      className={`max-w-none [image-rendering:pixelated] ${crop && box ? 'absolute' : ''} ${crop && box ? '' : className}`}
      style={{
        ...(crop && box ? { left: -box.x * factor, top: -box.y * factor } : null),
        ...(known ? { width: known.w * factor, height: known.h * factor } : null),
        ...(ready ? null : { opacity: 0 }),
        ...style,
      }}
    />
  );

  if (crop && box) {
    return (
      <span className={`relative block shrink-0 overflow-hidden ${className}`} style={{ width: box.w * factor, height: box.h * factor }}>
        {image}
      </span>
    );
  }
  if (fit && !ready) {
    // Caixa reservada até a medida sair: o layout não pula quando a imagem chega.
    return <span className={`relative block shrink-0 overflow-hidden ${className}`} style={{ width: fit, height: fit }}>{image}</span>;
  }
  return image;
}

export default memo(Sprite);
