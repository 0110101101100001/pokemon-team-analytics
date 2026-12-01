import { memo, useState } from 'react';
import { BookCheck, BookPlus } from 'lucide-react';

/**
 * Botão do modo Pokédex no card: registra o Pokémon na dex da conta, ou tira. Só aparece com o modo ligado
 * (Configurações da conta → Minha dex). Área de toque de 40 × 40; o ícone dá um pulo a cada toque.
 */
function DexRegisterButton({ name, label, active, onToggle, className = '' }) {
  const [bumps, setBumps] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        setBumps((count) => count + 1);
        onToggle(name, !active);
      }}
      aria-pressed={active}
      aria-label={active ? `Tirar ${label} da sua dex` : `Registrar ${label} na sua dex`}
      title={active ? 'Registrado na sua dex: toque para tirar' : 'Registrar na dex'}
      className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-[color,opacity,background-color] focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
        active ? 'bg-accent/15 text-accent-text' : 'text-ink opacity-70 hover:text-accent-text hover:opacity-100'
      } ${className}`}
    >
      <span key={bumps} className={bumps ? 'animate-bubble-pop motion-reduce:animate-none' : ''}>
        {active
          ? <BookCheck className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden="true" />
          : <BookPlus className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />}
      </span>
    </button>
  );
}

export default memo(DexRegisterButton);
