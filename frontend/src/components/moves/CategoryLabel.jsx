import { CircleDashed, Orbit, Swords } from 'lucide-react';
import { DAMAGE_CLASS_LABELS } from '../../i18n/labels';

// Ícone de cada categoria, sempre ao lado do texto (o ícone sozinho não diz a categoria).
const ICONS = { physical: Swords, special: Orbit, status: CircleDashed };

/** "⚔ Físico", "◎ Especial", "◌ Status": a categoria do golpe com o ícone antes do nome. */
export default function CategoryLabel({ category, className = '' }) {
  const Icon = ICONS[category];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {DAMAGE_CLASS_LABELS[category] ?? category}
    </span>
  );
}
