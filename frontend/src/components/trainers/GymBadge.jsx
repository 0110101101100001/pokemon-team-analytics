import { badgeSpriteUrl } from '../../utils/badges';

/** Insígnia de ginásio (arte oficial). Fora do mapa de insígnias não mostra nada: o nome segue escrito. */
export default function GymBadge({ name, region, className = 'h-6 w-6' }) {
  const src = badgeSpriteUrl(name, region);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={name}
      title={name}
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      className={`official-art shrink-0 object-contain ${className}`}
    />
  );
}
