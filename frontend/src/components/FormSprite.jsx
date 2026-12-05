import { useMemo, useState } from 'react';
import { useGridSprite } from '../hooks/useGridSprite';
import { isPixelSprite, spriteRawUrl } from '../services/sprites';

/**
 * Sprite de 64px das grades de Megas e Gigantamax, no "Sprite da grade" das Preferências (pixel art com a economia
 * de dados). Cada imagem é tentada pela CDN e, se ela recusar (o jsDelivr nega com 403 o que ainda não tem em cache),
 * pelo GitHub. Se faltar, vem a pixel art da forma e depois a da forma base (`baseId`): Megas e Gigantamax novas podem
 * ainda não ter sprite no repositório da PokéAPI.
 */
export default function FormSprite({ id, baseId }) {
  const gridSprite = useGridSprite();
  const sources = useMemo(() => {
    const own = gridSprite(id);
    const base = baseId ? gridSprite(baseId) : null;
    return [...new Set([own.src, own.fallback, base?.src, base?.fallback]
      .filter(Boolean)
      .flatMap((url) => [url, spriteRawUrl(url)])
      .filter(Boolean))];
  }, [gridSprite, id, baseId]);
  const [failed, setFailed] = useState({ sources, count: 0 });
  const count = failed.sources === sources ? failed.count : 0;
  const src = sources[Math.min(count, sources.length - 1)];
  const pixel = isPixelSprite(src);
  return (
    <img
      src={src}
      alt=""
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      onError={() => setFailed({ sources, count: count + 1 })}
      className={`h-16 w-16 shrink-0 object-contain ${pixel ? '[image-rendering:pixelated]' : ''}`}
    />
  );
}
