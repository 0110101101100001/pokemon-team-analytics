// Itens oficiais das mecânicas de batalha (sprites da PokéAPI, public/sprites/mecanicas): Key Stone (Mega),
// Z-Ring, Dynamax Band, Tera Orb e Poké Ball. O Tera Orb não é pixel art e leva a classe official-art.
const MECHANICS = {
  mega: { file: 'key-stone', name: 'Key Stone', pixel: true },
  z: { file: 'z-ring', name: 'Z-Ring', pixel: true },
  dynamax: { file: 'dynamax-band', name: 'Dynamax Band', pixel: true },
  tera: { file: 'tera-orb', name: 'Tera Orb', pixel: false },
  capture: { file: 'poke-ball', name: 'Poké Ball', pixel: true },
};

/** Ícone decorativo (alt vazio): o texto ao lado já diz a mecânica. */
export default function MechanicIcon({ mechanic, className = 'h-5 w-5' }) {
  const item = MECHANICS[mechanic];
  if (!item) return null;
  return (
    <img
      src={`/sprites/mecanicas/${item.file}.png`}
      alt=""
      width={30}
      height={30}
      loading="lazy"
      decoding="async"
      className={`shrink-0 object-contain ${item.pixel ? '[image-rendering:pixelated]' : 'official-art'} ${className}`}
    />
  );
}

export const MECHANIC_NAMES = Object.fromEntries(Object.entries(MECHANICS).map(([key, item]) => [key, item.name]));
