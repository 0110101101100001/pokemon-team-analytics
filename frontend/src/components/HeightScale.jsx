import { memo, useEffect, useRef, useState } from 'react';
import { HUMAN_REFERENCE_M, computeScale, opaqueBounds } from '../utils/heightScale';

const HUMAN_URL = '/human-silhouette.png';
// Altura mínima do quadro, em px; no card ele cresce até ocupar a altura que sobra.
const PLATE_MIN_PX = 140;

const meters = (value, digits = 1) =>
  `${value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })} m`;
const barLabel = (value) => meters(value, value < 1 ? 1 : 0);

// Caixa opaca de cada arte já medida (a escala é recalculada a cada redimensionamento, a arte não).
const boundsCache = new Map();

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

function useArtworkBounds(url) {
  const [bounds, setBounds] = useState(() => boundsCache.get(url) ?? null);
  useEffect(() => {
    if (boundsCache.has(url)) {
      setBounds(boundsCache.get(url));
      return undefined;
    }
    let active = true;
    setBounds(null);
    measureArtwork(url).then((measured) => {
      if (measured) boundsCache.set(url, measured);
      if (active) setBounds(measured);
    });
    return () => { active = false; };
  }, [url]);
  return bounds;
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
function Silhouette({ url, crop, width, height, color, className = '', ...rest }) {
  const scale = height / crop.h;
  const mask = `url("${url}") ${-crop.x * scale}px ${-crop.y * scale}px / ${crop.width * scale}px ${crop.height * scale}px no-repeat`;
  return <span className={`block shrink-0 ${className}`} style={{ width, height, backgroundColor: color, WebkitMask: mask, mask }} {...rest} />;
}

// A silhueta humana já vem recortada sem margem: a caixa é a imagem inteira (718 × 1546).
const HUMAN_CROP = { x: 0, y: 0, w: 718, h: 1546, width: 718, height: 1546 };

/**
 * Medidas & Escala: o Pokémon ao lado de uma silhueta humana de referência, na mesma escala de pixels por metro, com
 * uma barra de escala derivada dela. `measureM` é a medida oficial (altura, ou comprimento quando `lengthMeasured`);
 * `color`, a tinta da silhueta. O quadro ocupa a altura livre do card (que precisa ser flex em coluna).
 */
function HeightScale({ measureM, artworkUrl, name, color = 'var(--ink)', lengthMeasured = false }) {
  const bounds = useArtworkBounds(artworkUrl);
  const [plateRef, plate] = useElementSize();
  if (!measureM || !artworkUrl) return null;
  const scale = bounds && plate && computeScale({ measureM, bounds, lengthMeasured, plate });

  return (
    <figure className="mt-1 flex min-h-0 flex-1 flex-col">
      {/* As silhuetas ficam em absoluto: o tamanho do quadro vem só do espaço livre, nunca delas. */}
      <div ref={plateRef} className="relative flex-1 overflow-hidden border-b-[1.5px] border-ink/70" style={{ minHeight: PLATE_MIN_PX }}>
        {scale && (
          <div className="absolute inset-0 flex items-end justify-center gap-6 px-3">
            <Silhouette url={HUMAN_URL} crop={HUMAN_CROP} {...scale.human} color="var(--ink)" className="opacity-[0.55]" aria-hidden="true" />
            <Silhouette
              url={artworkUrl}
              crop={bounds}
              width={scale.pokemon.width}
              height={scale.pokemon.height}
              color={color}
              role="img"
              aria-label={`Silhueta de ${name}, ${meters(measureM)}, ao lado de um humano de ${meters(HUMAN_REFERENCE_M, 2)}`}
            />
          </div>
        )}
      </div>
      <figcaption className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-umber">
        <span className="flex items-center gap-1.5">
          {scale && (
            <>
              <span aria-hidden="true" className="block h-1.5 border-x-[1.5px] border-b-[1.5px] border-ink/60" style={{ width: scale.bar.px }} />
              {barLabel(scale.bar.meters)}
            </>
          )}
        </span>
        <span className="italic">Humano: {meters(HUMAN_REFERENCE_M, 2)} · {name}: {meters(measureM)}</span>
      </figcaption>
      {lengthMeasured && (
        <p className="mt-1.5 text-[11px] text-umber">
          Para este Pokémon, a medida oficial indica o comprimento do corpo, não a altura em pé.
        </p>
      )}
    </figure>
  );
}

export default memo(HeightScale);
