import { memo, useEffect, useRef, useState } from 'react';
import { computeScale, humanFor, opaqueBounds } from '../utils/heightScale';
import { formatHeight, formatScaleBar } from '../utils/units';
import { usePreferences } from '../preferences/usePreferences';
import { SHORT_LIMIT_M, SHORT_MESSAGE, useBirthdayTheme } from '../theme/birthday';
import { resizedSources } from '../services/sprites';

// Altura mínima do quadro, em px; no card ele cresce até ocupar a altura que sobra.
const PLATE_MIN_PX = 300;


// Caixa opaca de cada arte já medida (a escala é recalculada a cada redimensionamento, a arte não), com a URL que
// carregou: { bounds, url }.
const boundsCache = new Map();

// A arte vem em WebP pelo wsrv.nl (~35 KB em vez de ~120 KB), no tamanho original para a lupa não borrar.
const ARTWORK_WIDTH = 512;

/** Mede a primeira das URLs que carregar: { bounds, url }, ou null se nenhuma carregar. */
async function measureFirst(urls) {
  for (const url of urls) {
    const bounds = await measureArtwork(url);
    if (bounds) return { bounds, url };
  }
  return null;
}

/** Mede a arte uma vez por URL (id da forma). Sem leitura de pixels (CORS), usa a imagem inteira e avisa. */
function measureArtwork(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = image;
      const whole = { x: 0, y: 0, w: width, h: height, width, height };
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        resolve(opaqueBounds(context.getImageData(0, 0, width, height).data, width, height) ?? whole);
      } catch (error) {
        console.warn('Arte sem leitura de pixels; a escala usa a imagem inteira:', error);
        resolve(whole);
      }
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** A arte medida: { bounds, url } (a reduzida ou, se ela falhar, a original), ou null enquanto mede. */
function useArtwork(url) {
  const [artwork, setArtwork] = useState(() => boundsCache.get(url) ?? null);
  useEffect(() => {
    if (boundsCache.has(url)) {
      setArtwork(boundsCache.get(url));
      return undefined;
    }
    let active = true;
    setArtwork(null);
    measureFirst(resizedSources(url, ARTWORK_WIDTH)).then((measured) => {
      if (measured) boundsCache.set(url, measured);
      if (active) setArtwork(measured);
    });
    return () => { active = false; };
  }, [url]);
  return artwork;
}

/** Tamanho atual do elemento em px (null antes da primeira medida). */
function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}

/** Uma imagem como máscara na cor `color`, recortada pela caixa `crop` (px da imagem) e desenhada em `width × height`. */
function Silhouette({ url, crop, width, height, color, className = '', style, ...rest }) {
  const scale = height / crop.h;
  const mask = `url("${url}") ${-crop.x * scale}px ${-crop.y * scale}px / ${crop.width * scale}px ${crop.height * scale}px no-repeat`;
  return <span className={`block shrink-0 ${className}`} style={{ ...style, width, height, backgroundColor: color, WebkitMask: mask, mask }} {...rest} />;
}

/** Traço no chão, no lugar de uma figura pequena demais para aparecer (menos de 4 px). */
function Marker({ figure }) {
  return (
    <span
      aria-hidden="true"
      className="absolute bottom-0 block w-0.5 bg-ink"
      style={{ left: figure.x + figure.width / 2 - 1, height: 6 }}
    />
  );
}

/** Uma figura do quadro na posição e no tamanho que computeScale calculou (ou o traço, se for minúscula). */
function Figure({ figure, url, crop, color, className = '' }) {
  if (figure.marker) return <Marker figure={figure} />;
  return (
    <Silhouette
      url={url}
      crop={crop}
      width={figure.width}
      height={figure.height}
      color={color}
      className={`absolute ${className}`}
      style={{ left: figure.x, top: figure.y }}
      aria-hidden="true"
    />
  );
}

/** Lupa: a figura pequena ampliada em um canto de cima, com a linha até onde ela está em escala real. */
function Lens({ lens, plate, url, crop, color, className = '' }) {
  return (
    <>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0" width={plate.width} height={plate.height}>
        <line x1={lens.from.x} y1={lens.from.y} x2={lens.to.x} y2={lens.to.y} stroke="currentColor" strokeWidth="1" className="text-ink/45" />
      </svg>
      <div aria-hidden="true" className="absolute flex flex-col items-center" style={{ left: lens.x, top: lens.y, width: lens.size }}>
        <span className="flex items-center justify-center rounded-full border-[1.5px] border-ink/60 bg-surface" style={{ width: lens.size, height: lens.size }}>
          <Silhouette url={url} crop={crop} width={lens.figure.width} height={lens.figure.height} color={color} className={className} />
        </span>
        <span className="mt-0.5 text-xs leading-none text-ink-soft">ampliado</span>
      </div>
    </>
  );
}

/**
 * Altura e peso: o Pokémon ao lado de uma silhueta humana de referência (a do sexo do perfil), na mesma escala de pixels por metro, com
 * uma barra de escala derivada dela. `measureM` é a medida usada (altura, ou comprimento quando `lengthMeasured`);
 * `pokedexM`, a medida oficial quando ela é outra (modo Accurate); `ready` falso deixa o quadro vazio até a altura
 * Accurate chegar. `color` é a tinta da silhueta. O quadro ocupa a altura livre do card (que precisa ser flex em coluna), com no mínimo
 * PLATE_MIN_PX. Posições, lupa e barra vêm de computeScale (utils/heightScale.js); nada passa da borda.
 */
function HeightScale({ measureM, pokedexM = null, ready = true, artworkUrl, name, color = 'var(--ink)', lengthMeasured = false }) {
  const { units, gender, height_cm: heightCm } = usePreferences().values;
  const birthday = useBirthdayTheme();
  const reference = humanFor(gender, heightCm);
  const humanLabel = reference.own ? 'Você' : reference.name;
  const height = (value, digits) => formatHeight(value, units, digits);
  const artwork = useArtwork(artworkUrl);
  const bounds = artwork?.bounds;
  const [plateRef, plate] = useElementSize();
  if (!artworkUrl) return null;
  if (!measureM) return <p className="mt-2 text-sm text-ink-soft">Sem altura registrada.</p>;
  const scale = ready && bounds && plate && computeScale({ measureM, bounds, lengthMeasured, plate, human: reference });
  const humanMagnified = `${humanLabel} ${gender === 'female' ? 'ampliada' : 'ampliado'}`;
  const magnified = scale?.lens ? (scale.lens.target === 'human' ? humanMagnified : 'Pokémon ampliado') : null;
  const summary = `Comparação de escala: ${humanLabel}, de ${height(reference.heightM, 2)}, e ${name}, de ${height(measureM)}${magnified ? `, ${magnified}` : ''}`;
  const human = { url: reference.url, crop: reference.crop, color: 'var(--ink)', className: 'opacity-[0.55]' };
  const pokemon = { url: artwork?.url, crop: bounds, color };

  return (
    <figure className="mt-1 flex min-h-0 flex-1 flex-col">
      {/* As figuras ficam em absoluto: o tamanho do quadro vem só do espaço livre, nunca delas. */}
      <div
        ref={plateRef}
        role="img"
        aria-label={summary}
        className="relative flex-1 overflow-hidden border-b-[1.5px] border-ink/70"
        style={{ minHeight: PLATE_MIN_PX }}
      >
        {scale && (
          <>
            <Figure figure={scale.human} {...human} />
            <Figure figure={scale.pokemon} {...pokemon} />
            {scale.lens && <Lens lens={scale.lens} plate={plate} {...(scale.lens.target === 'human' ? human : pokemon)} />}
          </>
        )}
      </div>
      <figcaption className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-soft">
        <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
          {scale && (
            <>
              <span aria-hidden="true" className="block h-1.5 border-x-[1.5px] border-b-[1.5px] border-ink/60" style={{ width: scale.bar.px }} />
              {formatScaleBar(scale.bar.meters, units)}
            </>
          )}
        </span>
        <span>
          {/* A altura da Pokédex já está acima do desenho: o Pokémon só entra aqui quando a medida do sprite é outra. */}
          {humanLabel}: {height(reference.heightM, 2)}{pokedexM ? ` · ${name}: ${height(measureM)} em pé` : ''}
          {magnified ? ` (${magnified})` : ''}
        </span>
      </figcaption>
      {/* Aniversário: o Pokémon pequeno reclama como o Ed (Fullmetal Alchemist). */}
      {birthday && measureM < SHORT_LIMIT_M && (
        <p className="mt-1.5 font-serif text-sm font-bold italic text-ink">{name}: “{SHORT_MESSAGE}”</p>
      )}
      {lengthMeasured && (
        <p className="mt-1.5 text-xs text-ink-soft">
          Para este Pokémon, a medida oficial indica o comprimento do corpo, não a altura em pé.
        </p>
      )}
    </figure>
  );
}

export default memo(HeightScale);
