import { DAMAGE_CLASS_LABELS } from '../../i18n/labels';

// Ícones de categoria dos jogos (pixel art 32 × 14, os do Pokémon Showdown), em public/sprites/categorias/.
const ICONS = new Set(['physical', 'special', 'status']);

/** A categoria do golpe: o ícone dos jogos e o nome ao lado (o ícone sozinho não diz a categoria). */
export default function CategoryLabel({ category, className = '' }) {
  if (!category) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      {ICONS.has(category) && (
        <img
          src={`/sprites/categorias/${category}.png`}
          alt=""
          width={32}
          height={14}
          decoding="async"
          className="h-[14px] w-8 shrink-0 [image-rendering:pixelated]"
        />
      )}
      {DAMAGE_CLASS_LABELS[category] ?? category}
    </span>
  );
}
