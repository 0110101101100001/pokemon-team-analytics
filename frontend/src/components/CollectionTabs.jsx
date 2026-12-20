import { memo } from 'react';
import { BookOpen, Heart, History, LogIn, Trash2, TriangleAlert } from 'lucide-react';
import EmptyState from './EmptyState';
import BrushLoader from './BrushLoader';

export const COLLECTIONS = {
  all: { label: 'Todos', icon: BookOpen },
  favorites: { label: 'Favoritos', icon: Heart },
  history: { label: 'Histórico', icon: History },
};

const NOTICES = {
  favorites: {
    signedOut: 'Entre na sua conta para guardar seus Pokémon favoritos.',
  },
  history: {
    signedOut: 'Entre na sua conta para ver os Pokémon que você visitou.',
  },
};

/**
 * Seletor entre a Pokédex completa, os favoritos e o histórico do usuário: botões compactos, na linha do contador.
 * Mesma troca de coleção de antes (o estado vive em usePokedexFilters); só o desenho mudou.
 * No celular, ao lado do título, cada botão vira só o ícone (44 × 44); o nome e a contagem ficam para leitores de
 * tela e no title. Do sm em diante, só o nome, sem ícone. O "Limpar histórico" fica aqui do sm em diante; no celular
 * ele vai para a linha do subtítulo (ClearHistoryLink), e a linha das abas cabe ao lado do título.
 */
function CollectionTabsComponent({ view, onChange, counts, onClearHistory, error }) {
  return (
    <div className="flex items-center justify-end gap-x-1.5 gap-y-1.5 sm:flex-wrap sm:gap-x-2">
      {/* Grupo de alternância (como Grade/Lista): um bloco com divisórias e a opção ativa preenchida. */}
      <div role="tablist" aria-label="Coleções" className="inline-flex shrink-0 divide-x-[1.5px] divide-line-strong overflow-hidden rounded-sm border-[1.5px] border-line-strong">
        {Object.entries(COLLECTIONS).map(([key, { label, icon: Icon }]) => {
          const selected = view === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(key)}
              title={counts[key] > 0 ? `${label} (${counts[key]})` : label}
              className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-reading text-sm sm:h-8 sm:w-auto sm:px-3 transition-colors focus:outline-none focus-visible:relative focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
                selected
                  ? 'bg-accent/15 font-semibold text-ink'
                  : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4 sm:hidden" aria-hidden="true" />
              <span className="max-sm:sr-only">{label}</span>
              {counts[key] > 0 && (
                <span className="font-mono text-xs tabular-nums text-ink-soft max-sm:sr-only">{counts[key]}</span>
              )}
            </button>
          );
        })}
      </div>

      {view === 'history' && counts.history > 0 && (
        <button
          type="button"
          onClick={onClearHistory}
          aria-label="Limpar histórico"
          title="Limpar histórico"
          className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-reading text-sm font-medium text-vermilion-deep transition-colors hover:bg-vermilion-deep/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt max-sm:hidden"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Limpar histórico</span>
        </button>
      )}

      {error && (
        <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-vermilion-deep">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * "Limpar histórico" do celular: link de texto na linha da contagem, só com a aba Histórico aberta e com algo nela.
 * Chama o mesmo `onClearHistory` do botão do sm em diante.
 */
export function ClearHistoryLink({ view, count, onClearHistory }) {
  if (view !== 'history' || !(count > 0)) return null;
  return (
    <button
      type="button"
      onClick={onClearHistory}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap font-reading text-sm font-medium text-vermilion-deep underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt sm:hidden"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      Limpar histórico
    </button>
  );
}

/**
 * Estado de uma coleção que impede mostrar a grade (sem login, carregando, falha ou vazia).
 * Devolve null quando há Pokémon para listar. Vazia e com falha usam o EmptyState (ir à Pokédex, tentar de novo).
 */
function CollectionNoticeComponent({ view, status, isEmpty, onLogin, onExplore, onRetry }) {
  const notices = NOTICES[view];
  if (!notices) return null;
  if (status === 'error') {
    return <EmptyState copy="networkError" role="alert" action={onRetry ? { onClick: onRetry } : undefined} />;
  }
  if (status === 'ready' && isEmpty) {
    return <EmptyState copy={view} action={onExplore ? { onClick: onExplore } : undefined} />;
  }

  let content = null;
  if (status === 'signed-out') {
    content = (
      <>
        <p>{notices.signedOut}</p>
        <button type="button" onClick={onLogin} className="btn-action mt-4 font-serif">
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Entrar / Cadastrar
        </button>
      </>
    );
  } else if (status === 'loading') {
    content = <BrushLoader label="Carregando..." />;
  }
  if (!content) return null;

  const { icon: Icon } = COLLECTIONS[view];
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-sm font-medium text-umber">
      <div className="ink-stamp mb-4 h-14 w-14 text-umber">
        <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <div className="max-w-sm">{content}</div>
    </div>
  );
}

export const CollectionNotice = memo(CollectionNoticeComponent);
export default memo(CollectionTabsComponent);
