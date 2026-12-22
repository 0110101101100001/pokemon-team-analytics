import { DAMAGE_CLASS_LABELS } from '../../i18n/labels';

// Ícones de categoria dos jogos (pixel art 32 × 14, os do Pokémon Showdown), em public/sprites/categorias/.
const ICONS = new Set(['physical', 'special', 'status']);

/**
 * A categoria do golpe: o ícone dos jogos e o nome ao lado. `iconOnly` (tabela de golpes e ficha de batalha, com
 * pouca largura): só o ícone, com o nome no alt e no title.
 */
export default function CategoryLabel({ category, iconOnly = false, className = '' }) {
  if (!category) return null;
  const label = DAMAGE_CLASS_LABELS[category] ?? category;
  const showIcon = ICONS.has(category);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`} title={iconOnly && showIcon ? label : undefined}>
      {showIcon && (
        <img
          src={`/sprites/categorias/${category}.png`}
          alt={iconOnly ? label : ''}
          width={32}
          height={14}
          decoding="async"
          className="h-[14px] w-8 shrink-0 [image-rendering:pixelated]"
        />
      )}
      {(!iconOnly || !showIcon) && label}
    </span>
  );
}
