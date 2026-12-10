import { memo, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react';
import ProfileSprite from './ProfileSprite';
import { formatSlug } from '../../utils/filters';
import { arrangeProfiles, searchProfiles } from '../../utils/profileSearch';
import { trapFocus, useModalBehavior } from '../../hooks/useModalBehavior';

const GENERATIONS = Array.from({ length: 9 }, (_, index) => index + 1);
const PAGE_SIZE = 18;
const MISSING = <span aria-hidden="true" className="font-serif text-2xl font-black text-umber">?</span>;
const ICON_BUTTON =
  'inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/60 text-ink transition-colors hover:bg-ink/5 disabled:cursor-default disabled:opacity-30';

const Option = memo(function Option({ entry, selected, onChoose }) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onChoose(entry.id)}
        className={`flex w-full cursor-pointer flex-col items-center rounded-sm border-[1.5px] px-1 pb-1.5 pt-1 transition-colors ${
          selected ? 'border-accent-text bg-accent/10' : 'border-ink/20 hover:border-ink/70'
        }`}
      >
        <span className="flex h-16 w-16 max-w-full items-center justify-center overflow-hidden">
          <ProfileSprite id={entry.id} fallback={MISSING} className="h-16 w-16" />
        </span>
        <span className="w-full truncate text-center text-[13px] leading-tight text-ink">{formatSlug(entry.species)}</span>
        <span className="font-reading text-xs tabular-nums text-ink-soft">{String(entry.number).padStart(4, '0')}</span>
      </button>
    </li>
  );
});

/**
 * Escolha do Pokémon do perfil, em uma tela por cima das Configurações da conta (o fundo fica desfocado): busca,
 * filtro por geração, favoritos primeiro e grade paginada de 18. Abre na página de quem está escolhido; Esc, o X ou
 * um clique fora fecham, e o foco volta ao avatar.
 */
function ProfilePickerModal({ species, favorites, selectedId, onChoose, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  useModalBehavior(onClose, closeRef);
  const [query, setQuery] = useState('');
  const [generation, setGeneration] = useState(null);
  const [favoritesFirst, setFavoritesFirst] = useState(false);
  const favoriteSet = useMemo(() => new Set(favorites ?? []), [favorites]);
  const [page, setPage] = useState(() => Math.max(0, Math.floor(species.findIndex((entry) => entry.id === selectedId) / PAGE_SIZE)));

  const results = useMemo(
    () => arrangeProfiles(searchProfiles(species, query), { generation, favorites: favoriteSet, favoritesFirst }),
    [species, query, generation, favoriteSet, favoritesFirst],
  );
  const titleId = useId();
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const options = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const search = (event) => {
    setQuery(event.target.value);
    setPage(0);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-scrim/60 p-2 backdrop-blur-sm animate-fade-in motion-reduce:animate-none sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => trapFocus(event, dialogRef.current)}
        className="paper-card relative flex max-h-[min(92dvh,760px)] w-full max-w-3xl flex-col overflow-hidden font-reading shadow-panel"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-ink/15 px-4 py-3 sm:px-5">
          <h2 id={titleId} className="min-w-0 flex-1 font-serif text-xl font-black text-ink sm:text-2xl">Pokémon do perfil</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Fechar" className={ICON_BUTTON}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col px-4 pb-3 pt-3 sm:px-5">
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <select
              value={generation ?? ''}
              onChange={(event) => {
                setGeneration(event.target.value ? Number(event.target.value) : null);
                setPage(0);
              }}
              aria-label="Geração"
              className="paper-field h-9 px-2 text-sm"
            >
              <option value="">Todas as gerações</option>
              {GENERATIONS.map((value) => <option key={value} value={value}>Geração {value}</option>)}
            </select>
            {favoriteSet.size > 0 && (
              <button
                type="button"
                aria-pressed={favoritesFirst}
                onClick={() => {
                  setFavoritesFirst((current) => !current);
                  setPage(0);
                }}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] px-3 text-sm transition-colors ${
                  favoritesFirst ? 'border-accent-text bg-accent/15 font-semibold text-ink' : 'border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink'
                }`}
              >
                <Heart className={`h-4 w-4 ${favoritesFirst ? 'fill-current' : ''}`} aria-hidden="true" />
                Favoritos primeiro
              </button>
            )}
          </div>

          <label className="relative mt-2 block shrink-0">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={search}
              aria-label="Buscar Pokémon por nome ou número"
              placeholder="Nome ou número..."
              className="h-10 w-full rounded-none border-0 border-b-[1.5px] border-line-strong bg-transparent pl-8 pr-2 text-base text-ink"
            />
          </label>

          <div className="min-h-0 flex-1 overflow-y-auto py-4">
            {options.length ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {options.map((entry) => (
                  <Option key={entry.id} entry={entry} selected={entry.id === selectedId} onChoose={onChoose} />
                ))}
              </ul>
            ) : (
              <p role="status" className="py-10 text-center text-ink-soft">Nenhum Pokémon com esse nome ou número.</p>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink/15 pt-3">
            <button type="button" onClick={() => setPage(page - 1)} disabled={page === 0} aria-label="Página anterior" className={ICON_BUTTON}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="text-sm tabular-nums text-ink-soft" aria-live="polite">{page + 1} de {pages}</p>
            <button type="button" onClick={() => setPage(page + 1)} disabled={page + 1 >= pages} aria-label="Próxima página" className={ICON_BUTTON}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(ProfilePickerModal);
