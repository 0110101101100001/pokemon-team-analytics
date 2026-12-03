import { Languages } from 'lucide-react';

/**
 * Nota do idioma do efeito com o botão que troca o texto em inglês da PokéAPI pela tradução feita por IA (e volta).
 * `on`: a tradução está ligada. A escolha vale para o site inteiro (hooks/useEffectTranslation).
 */
export default function EffectTranslationToggle({ on, onToggle, className = '' }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 font-reading text-xs font-normal text-ink-soft ${className}`}>
      <span className="italic">{on ? 'tradução feita por IA' : 'texto em inglês'}</span>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={on}
        title={on ? 'Voltar ao texto original da PokéAPI, em inglês' : 'Mostrar a tradução para o português, feita por IA'}
        className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-ink/30 bg-paper px-1.5 py-0.5 font-semibold not-italic text-ink transition-colors hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
      >
        <Languages className="h-3.5 w-3.5" aria-hidden="true" />
        {on ? 'Ver original' : 'Traduzir'}
      </button>
    </span>
  );
}
