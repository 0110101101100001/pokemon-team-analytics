import { blobHash } from '../utils/blob';

// Acima disto numa tela, os carimbos saem sem o filtro de borda (cada filtro SVG custa uma pintura à parte).
export const ROUGH_STAMP_LIMIT = 7;

/** Giro do carimbo, de −5° a +5°, sempre o mesmo para o mesmo `seed` (id do Pokémon, da batalha…). */
export const stampRotation = (seed) => (blobHash(Number(seed) || 0) % 11) - 5;

/**
 * Carimbo de borracha (o "Ás" dos times da Liga): borda na cor de destaque, levemente torto. `rough`: com a borda irregular;
 * quem renderiza vários decide pelo índice (< ROUGH_STAMP_LIMIT).
 */
export default function RubberStamp({ seed = 0, rough = true, className = '', children, ...props }) {
  return (
    <span
      data-rough={rough || undefined}
      className={`rubber-stamp ${className}`}
      style={{ '--stamp-rotate': `${stampRotation(seed)}deg` }}
      {...props}
    >
      {children}
    </span>
  );
}
