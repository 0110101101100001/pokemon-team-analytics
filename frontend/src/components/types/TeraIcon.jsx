import { useTypeNames } from '../../i18n/typeLanguage';

// As joias Tera de Scarlet/Violet, uma por tipo e a Stellar (Pokémon Showdown, public/sprites/tera).
export const TERA_ICON_TYPES = new Set([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy', 'stellar',
]);

/**
 * Ícone do tipo Tera. Sem `label`, é decorativo (o nome vem escrito ao lado); com `label`, o próprio
 * ícone diz o tipo. Não é pixel art: a classe official-art leva o infravermelho do tema do Nickit (theme-fx.css).
 */
export default function TeraIcon({ type, label = false, className = 'h-5 w-5' }) {
  const { typeLabel } = useTypeNames();
  const slug = type?.toLowerCase();
  if (!TERA_ICON_TYPES.has(slug)) return null;
  const name = slug === 'stellar' ? 'Stellar' : typeLabel(slug);
  return (
    <img
      src={`/sprites/tera/${slug}.png`}
      alt={label ? `Tera ${name}` : ''}
      title={label ? `Tera ${name}` : undefined}
      width={60}
      height={60}
      loading="lazy"
      decoding="async"
      className={`official-art shrink-0 object-contain ${className}`}
    />
  );
}
