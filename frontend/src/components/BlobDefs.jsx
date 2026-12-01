import { memo } from 'react';
import { BLOB_SHAPES } from '../data/blobShapes';

/**
 * Definições SVG compartilhadas, montadas uma vez no root: as formas das manchas (clipPath "blob-N", usadas por
 * `.blob` com clip-path) e o filtro de borda irregular dos carimbos ("stamp-rough", .rubber-stamp). Nenhum card leva
 * um <svg> próprio.
 * Fica fora da tela, mas não com display:none: um clipPath dentro de um SVG oculto deixa de funcionar.
 */
function BlobDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
      <defs>
        {BLOB_SHAPES.map((d, index) => (
          <clipPath key={d} id={`blob-${index}`} clipPathUnits="objectBoundingBox">
            <path d={d} />
          </clipPath>
        ))}
        <filter id="stamp-rough" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="235" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" />
        </filter>
      </defs>
    </svg>
  );
}

export default memo(BlobDefs);
