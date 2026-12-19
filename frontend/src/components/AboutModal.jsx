import { memo, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Github, X } from 'lucide-react';
import { useModalBehavior } from '../hooks/useModalBehavior';

const REPOSITORY_URL = 'https://github.com/0110101101100001/pokemon-team-analytics';
const REPOSITORY_LABEL = REPOSITORY_URL.replace('https://github.com/', '');

const SOURCES = [
  { name: 'PokéAPI', role: 'Pokémon, golpes, itens, sprites e cries', url: 'https://pokeapi.co' },
  { name: 'Smogon', role: 'builds e uso mensal na Gen 9 e no Pokémon Champions', url: 'https://www.smogon.com/stats/' },
  { name: 'Pokémon Showdown', role: 'sprites animados e de treinadores, e os Pokémon liberados no Champions', url: 'https://pokemonshowdown.com' },
  { name: 'Pikalytics', role: 'tier list semanal e win rate do Pokémon Champions', url: 'https://www.pikalytics.com' },
  { name: 'Limitless', role: 'times de torneio do Pokémon Champions', url: 'https://play.limitlesstcg.com' },
];

const LINK = 'rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
const TERM = 'mb-0.5 text-xs font-bold text-umber';

function ExternalAnchor({ href, className = '', children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${LINK} ${className}`}>
      {children}
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

/** Fontes dos dados em uma frase: cada nome é o link, com o que veio dele entre parênteses. */
function SourceList() {
  return (
    <p className="leading-relaxed">
      {SOURCES.map(({ name, role, url }, index) => (
        <span key={name}>
          {index > 0 && (index === SOURCES.length - 1 ? ' e ' : ', ')}
          <ExternalAnchor href={url} className="font-semibold text-ink underline decoration-umber/50 underline-offset-4 hover:text-olive-ink">
            {name}
          </ExternalAnchor>{' '}
          ({role})
        </span>
      ))}
      .
    </p>
  );
}

function AboutModal({ onClose }) {
  const titleId = useId();
  const closeRef = useRef(null);
  useModalBehavior(onClose, closeRef);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim p-4 animate-fade-in motion-reduce:animate-none md:bg-scrim/80"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col paper-card shadow-panel animate-bubble-pop motion-reduce:animate-none"
      >
        <header className="flex items-start gap-3 border-b border-sepia/25 px-6 pb-4 pt-5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-serif text-2xl font-black tracking-tight text-ink">
              Smeargle<span className="text-olive-ink">pedia</span>
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-soft/20 bg-paper text-umber transition-colors hover:border-ink-soft/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {/* Focável para rolar pelo teclado. */}
        <div
          role="region"
          aria-labelledby={titleId}
          tabIndex={0}
          className="space-y-5 overflow-y-auto overscroll-contain px-6 pb-6 pt-4 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt"
        >
          <p className="leading-relaxed">
            Um site de um fã para fãs. Tem a Pokédex com a ficha de cada Pokémon e o uso dele na Smogon, os times da
            Liga, a montagem de times, a calculadora de dano e o meta do Pokémon Champions. É gratuito e não precisa de
            conta; com uma, seus favoritos, histórico e times ficam salvos.
          </p>

          <div>
            <h3 className={TERM}>Fontes dos dados</h3>
            <SourceList />
          </div>

          <p className="leading-relaxed">
            Feito por <strong className="font-serif">Kaíque Nunes</strong>. O código está em{' '}
            <ExternalAnchor href={REPOSITORY_URL} className="inline-flex items-center gap-1 font-medium text-ink underline decoration-umber/50 underline-offset-4 hover:text-olive-ink">
              <Github className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {REPOSITORY_LABEL}
            </ExternalAnchor>
          </p>

          <p className="border-t border-sepia/20 pt-3 text-xs leading-snug text-umber">
            Sem afiliação com Nintendo, Game Freak, The Pokémon Company, Smogon, Pokémon Showdown, Pikalytics ou
            Limitless.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(AboutModal);
