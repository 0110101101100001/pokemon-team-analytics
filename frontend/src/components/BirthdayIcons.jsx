// Ícones desenhados para as referências do tema de aniversário (theme/birthday.js). Desenhos próprios, só lembram a
// referência (a máscara do Cavaleiro é a exceção: arte oficial). Todos decorativos, 16px por padrão, na cor do texto (currentColor) salvo onde a cor é a graça.

const svgProps = (className) => ({
  viewBox: '0 0 16 16',
  width: 16,
  height: 16,
  'aria-hidden': true,
  className,
});

/** Banco de descanso (Hollow Knight): assento, encosto curvo e pés finos. */
export function BenchIcon({ className = 'h-4 w-4' }) {
  return (
    <svg {...svgProps(className)} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M2.5 9.5h11" />
      <path d="M3.5 9.5V6Q3.5 4 8 4t4.5 2v3.5" />
      <path d="M4 9.5 3 14M12 9.5l1 4.5M8 4v5.5" />
    </svg>
  );
}

/** Baú aberto (Zelda): tampa erguida e o brilho saindo. */
export function ChestIcon({ className = 'h-4 w-4' }) {
  return (
    <svg {...svgProps(className)}>
      <path d="M2.5 8h11v5.5h-11Z" fill="#8a5a2b" stroke="#f0c94a" strokeWidth="1" />
      <path d="M2.5 8 4 4.5h8L13.5 8" fill="#6f4520" stroke="#f0c94a" strokeWidth="1" />
      <path d="M7 8h2v2.2H7Z" fill="#f0c94a" />
      <path d="M8 1v2M5 2l.8 1.6M11 2l-.8 1.6" stroke="#fff3b0" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/** Bandeira quadriculada (pole position, box). */
export function CheckeredFlagIcon({ className = 'h-4 w-4' }) {
  return (
    <svg {...svgProps(className)}>
      <path d="M3 1.5v13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M3.7 2h10v6.5h-10Z" fill="#f4f6fb" />
      <path d="M3.7 2h2.5v2.2H3.7ZM8.7 2h2.5v2.2H8.7ZM6.2 4.2h2.5v2.1H6.2ZM11.2 4.2h2.5v2.1h-2.5ZM3.7 6.3h2.5v2.2H3.7ZM8.7 6.3h2.5v2.2H8.7Z" fill="#111827" />
    </svg>
  );
}

/**
 * Máscara do Cavaleiro (Hollow Knight): a cabeça da arte oficial do Cavaleiro de frente (wiki do Hollow Knight),
 * recortada sem a capa e sem o ferrão, em public/sprites/temas/.
 */
export function KnightMaskIcon({ className = 'h-5 w-5' }) {
  return <img src="/sprites/temas/cavaleiro-mascara.webp" alt="" aria-hidden="true" draggable={false} decoding="async" className={`object-contain ${className}`} />;
}

/** Pétalas da Gracídea (a fala do Shaymin na ficha): duas pétalas cor-de-rosa. */
function PetalsIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="h-5 w-5 shrink-0">
      <path d="M2.5 3Q9 1.5 8.5 8Q2 8.5 2.5 3Z" fill="#f4a7c4" />
      <path d="M7 11.5Q10.5 7.5 14 11.5Q10.5 15 7 11.5Z" fill="#f4a7c4" fillOpacity="0.6" />
    </svg>
  );
}

const THEME_SPRITES = '/sprites/temas';

/**
 * O enfeite de um card da Pokédex no aniversário (CARD_REFS, theme/birthday.js), dentro da área do sprite: por ora, só
 * a legenda. Com a classe card-ref, que só o tema mostra.
 */
export function CardReference({ entry }) {
  if (!entry.note) return null;
  return (
    <span className="card-ref card-note" data-mono={entry.mono || undefined}>
      {entry.note}
    </span>
  );
}

/** A fala de um Pokémon na ficha (SHEET_QUOTES): o texto e, se tiver, a imagem ao lado. */
export function SheetQuote({ quote }) {
  const { text, icon, pixel, petals } = typeof quote === 'string' ? { text: quote } : quote;
  return (
    <p className="mt-1.5 flex items-center gap-2 font-serif text-sm font-bold italic text-ink">
      {icon && (
        <img
          src={`${THEME_SPRITES}/${icon}`}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`h-6 w-auto shrink-0 ${pixel ? '[image-rendering:pixelated]' : ''}`}
        />
      )}
      {petals && <PetalsIcon />}
      “{text}”
    </p>
  );
}
