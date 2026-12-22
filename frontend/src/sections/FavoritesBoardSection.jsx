import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import SectionHeading from '../components/layout/SectionHeading';
import BoardSprite from '../components/favorites/BoardSprite';
import TypeIcon from '../components/types/TypeIcon';
import DevFavoritesViewer from '../components/favorites/DevFavoritesViewer';
import FavoritePickerDialog from '../components/favorites/FavoritePickerDialog';
import { useAccountBoard } from '../components/favorites/useAccountBoard';
import { renderBoardImage } from '../components/favorites/boardImage';
import { useTypeNames } from '../i18n/typeLanguage';
import { fetchVarieties, itemSpriteUrl } from '../services/api';
import { queryClient } from '../services/queryClient';
import { formatSlug } from '../utils/filters';
import { itemName } from '../utils/itemNames';
import { createLocalStore } from '../utils/localStore';
import {
  ALL_ROW, BOARD_CATEGORIES, BOARD_COLUMNS, BOARD_GENERATIONS, EMPTY_BOARD, ROMAN, SPRITE_STYLES, TEAM_SIZE,
  applyPick, boardPool, boardProgress, categoryCandidates, cellCandidates, cellKey, isShinySlot, parseBoard, sanitizeBoard, serializeBoard,
  teamCandidates, toggleShiny,
} from '../utils/favoritesBoard';

const store = createLocalStore({
  key: 'smearglepedia-favorites-board',
  parse: (text) => (text ? parseBoard(text) : EMPTY_BOARD),
  serialize: serializeBoard,
  fallback: EMPTY_BOARD,
});

const NO_VARIETIES = [];
const ROWS = [...BOARD_GENERATIONS, ALL_ROW];
const FOCUS = 'focus:outline-none focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt';

// Por quanto tempo o "Desfazer" fica na tela.
const UNDO_MS = 15000;

const rowLabel = (row) => (row === ALL_ROW ? 'todas as gerações' : `geração ${ROMAN[row - 1]}`);

function SlotSprite({ entry, size, style, shiny }) {
  if (!entry) return null;
  return <BoardSprite id={entry.id} style={style} size={size} shiny={shiny} />;
}

const slotName = (entry, shiny) => (entry ? `${formatSlug(entry.name)}${shiny ? ' shiny' : ''}` : '');

function StyleSwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Sprites" className="inline-flex divide-x-[1.5px] divide-line-strong overflow-hidden rounded-sm border-[1.5px] border-line-strong">
      {SPRITE_STYLES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`h-11 cursor-pointer px-4 font-reading text-sm transition-colors ${FOCUS} ${
            value === id ? 'bg-accent/15 font-semibold text-ink' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function BoardGrid({ board, entryByName, onOpen }) {
  const { typeLabel } = useTypeNames();
  const columnLabel = (column) => (column.type ? typeLabel(column.type) : column.label);
  return (
    <div className="relative overflow-x-auto pb-2">
      <table className="border-collapse border-2 border-ink bg-surface">
        <thead>
          <tr>
            <td className="sticky left-0 z-[1] h-14 w-14 bg-surface-2" />
            {BOARD_COLUMNS.map((column) => (
              <th
                key={column.id}
                scope="col"
                title={columnLabel(column)}
                className="h-14 w-14 min-w-14 border border-ink/25 p-0 font-reading text-xs font-semibold text-ink"
                style={column.type ? { background: `var(--type-${column.type})`, color: `var(--type-${column.type}-text)` } : undefined}
              >
                {column.type ? (
                  <>
                    <TypeIcon type={column.type} className="mx-auto h-7 w-7" />
                    <span className="sr-only">{columnLabel(column)}</span>
                  </>
                ) : column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row} className={row === ALL_ROW ? 'border-t-2 border-ink' : ''}>
              <th scope="row" className="sticky left-0 z-[1] h-14 w-14 border border-ink/25 bg-surface-2 font-serif text-lg font-black text-ink">
                {row === ALL_ROW ? <span className="font-reading text-sm font-semibold">Todos</span> : ROMAN[row - 1]}
              </th>
              {BOARD_COLUMNS.map((column) => {
                const entry = entryByName.get(board.cells[cellKey(row, column.id)]);
                const shiny = isShinySlot(board, { kind: 'cell', row, column: column.id });
                const tint = column.type ? `var(--type-${column.type})` : 'var(--surface-2)';
                return (
                  <td key={column.id} className="h-14 w-14 border border-ink/25 p-0">
                    <button
                      type="button"
                      onClick={() => onOpen({ kind: 'cell', row, column: column.id })}
                      aria-label={`${columnLabel(column)}, ${rowLabel(row)}: ${slotName(entry, shiny) || 'vazio'}`}
                      className={`flex h-14 w-14 cursor-pointer items-center justify-center hover:brightness-95 ${FOCUS}`}
                      style={{ background: `color-mix(in srgb, ${tint} ${row === ALL_ROW ? 60 : 38}%, var(--surface))` }}
                    >
                      <SlotSprite entry={entry} size={52} style={board.style} shiny={shiny} />
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tile({ label, onClick, children, ariaValue }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${ariaValue || 'vazio'}`}
      className={`flex h-[72px] w-[72px] cursor-pointer items-center justify-center border-[1.5px] border-ink bg-surface hover:bg-surface-2 ${FOCUS}`}
    >
      {children}
    </button>
  );
}

function CategoryTile({ category, value, style, shiny, entryByName, onOpen }) {
  const { typeLabel } = useTypeNames();
  const open = () => onOpen({ kind: 'category', id: category.id });
  let content = null;
  let ariaValue = '';
  if (category.kind === 'type' && value) {
    ariaValue = typeLabel(value);
    content = (
      <span className="flex h-full w-full items-center justify-center" style={{ background: `var(--type-${value})`, color: `var(--type-${value}-text)` }}>
        <TypeIcon type={value} className="h-10 w-10" />
      </span>
    );
  } else if (category.kind === 'ball' && value) {
    ariaValue = itemName(value);
    content = <img src={itemSpriteUrl(value)} alt="" width={30} height={30} className="h-[60px] w-[60px] [image-rendering:pixelated]" />;
  } else if (value) {
    const entry = entryByName.get(value);
    ariaValue = slotName(entry, shiny);
    content = <SlotSprite entry={entry} size={62} style={style} shiny={shiny} />;
  }
  return (
    <li className="flex w-[88px] flex-col items-center justify-end gap-1">
      <span className="text-center font-reading text-xs font-semibold leading-tight text-ink">{category.label}</span>
      <Tile label={category.label} onClick={open} ariaValue={ariaValue}>{content}</Tile>
    </li>
  );
}

function emptyHint({ row, column }) {
  if (row === ALL_ROW && column === 'generation') return 'A linha Todos e a coluna Geração ainda estão vazias.';
  if (row === ALL_ROW) return 'Esta coluna ainda está vazia.';
  if (column === 'generation') return 'Esta linha ainda está vazia.';
  return undefined;
}

/** O que a janela de escolha recebe para o espaço aberto: título, tipo de escolha, candidatos e o valor atual. */
function pickerFor(target, board, pool, typeLabel) {
  if (target.kind === 'cell') {
    const column = BOARD_COLUMNS.find((candidate) => candidate.id === target.column);
    const name = column.type ? typeLabel(column.type) : column.title ?? column.label;
    return {
      title: `${name} · ${target.row === ALL_ROW ? 'todas as gerações' : `geração ${ROMAN[target.row - 1]}`}`,
      candidates: cellCandidates(pool, target.row, target.column, board.cells),
      empty: emptyHint(target),
      value: board.cells[cellKey(target.row, target.column)],
    };
  }
  if (target.kind === 'team') {
    return {
      title: `Time · espaço ${target.slot + 1}`,
      candidates: teamCandidates(pool),
      value: board.team[target.slot],
    };
  }
  const category = BOARD_CATEGORIES.find((candidate) => candidate.id === target.id);
  return {
    title: category.label, kind: category.kind, candidates: categoryCandidates(pool, category.id), value: board.categories[category.id], lockedShiny: category.shiny,
  };
}

/**
 * Quadro de favoritos: um Pokémon por tipo em cada geração, mais inicial, forma alternativa, lendário e o favorito da
 * geração (entre os da linha); a linha de baixo guarda o favorito de cada coluna (entre os da coluna). Embaixo, o time
 * e as categorias. Qualquer espaço pode sair shiny. Fica salvo no navegador e, com a conta logada (`userId`), também
 * na conta (useAccountBoard). Sai como imagem PNG para compartilhar.
 */
export default function FavoritesBoardSection({ pokemonList, userId = null }) {
  const board = store.useValue();
  const { typeLabel } = useTypeNames();
  const { data: varieties = NO_VARIETIES } = useQuery({ queryKey: ['varieties'], queryFn: () => fetchVarieties() }, queryClient);
  const [target, setTarget] = useState(null);
  const [exporting, setExporting] = useState(false);
  // { message, board }: o quadro que o "Desfazer" devolve (o de antes do Limpar, ou o do navegador que a conta trocou).
  const [undo, setUndo] = useState(null);
  const account = useAccountBoard(store, userId);
  const [error, setError] = useState('');
  const [showDev, setShowDev] = useState(false);

  const pool = useMemo(() => boardPool(pokemonList, varieties), [pokemonList, varieties]);
  const entryByName = useMemo(() => new Map(pool.map((entry) => [entry.name, entry])), [pool]);
  const { done, total } = boardProgress(board);

  // Tira do quadro salvo o que não cabe mais no espaço. Espera as variedades, para não apagar a Gigantamax escolhida.
  useEffect(() => {
    if (!pokemonList.length || !varieties.length) return;
    const clean = sanitizeBoard(store.get(), pool);
    if (clean !== store.get()) store.set(clean);
  }, [pokemonList.length, varieties.length, pool]);

  const pick = useCallback((value) => {
    store.set(applyPick(store.get(), target, value, pool));
    setTarget(null);
  }, [target, pool]);

  const download = async () => {
    setExporting(true);
    setError('');
    try {
      const blob = await renderBoardImage(board, entryByName);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'favoritos.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Não deu para gerar a imagem. Tente de novo.');
    } finally {
      setExporting(false);
    }
  };

  // O quadro da conta tomou o lugar de um quadro diferente deste navegador: dá para voltar a ele.
  useEffect(() => {
    if (account.replaced) setUndo({ message: 'Abrimos o quadro salvo na sua conta.', action: 'Usar o deste navegador', board: account.replaced });
  }, [account.replaced]);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  const clear = () => {
    setUndo({ message: 'Quadro apagado.', action: 'Desfazer', board: store.get() });
    store.set(EMPTY_BOARD);
  };

  const restore = () => {
    store.set(undo.board);
    setUndo(null);
  };

  const picker = target ? pickerFor(target, board, pool, typeLabel) : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeading
        title="Quadro de favoritos"
        subtitle={`${done} de ${total} espaços preenchidos`}
        aside={(
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} disabled={exporting || !pokemonList.length} className="btn-action">
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
              Baixar imagem
            </button>
            {done > 0 && (
              <button type="button" onClick={clear} className="btn-outline">Limpar</button>
            )}
          </div>
        )}
      />
      {error && <p role="alert" className="text-sm text-accent-text">{error}</p>}
      {account.status === 'error' && (
        <p role="alert" className="text-sm text-accent-text">Não deu para salvar o quadro na sua conta. Ele continua neste navegador.</p>
      )}
      {account.status === 'unavailable' && (
        <p role="alert" className="text-sm text-accent-text">Não deu para abrir o quadro da sua conta. As mudanças ficam só neste navegador.</p>
      )}
      <p role="status" className="empty:hidden flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
        {undo && (
          <>
            {undo.message}
            <button type="button" onClick={restore} className="btn-outline">{undo.action}</button>
          </>
        )}
      </p>

      <div className="flex flex-wrap items-end gap-4">
        <label className="block w-full max-w-sm">
          <span className="paper-label">Título da imagem</span>
          <input
            type="text"
            value={board.title}
            maxLength={40}
            onChange={(event) => store.set({ ...board, title: event.target.value })}
            placeholder="Meus favoritos"
            className="paper-field"
          />
        </label>
        <div>
          <span className="paper-label">Sprites</span>
          <StyleSwitch value={board.style} onChange={(style) => store.set({ ...board, style })} />
        </div>
      </div>

      {pokemonList.length ? (
        <>
          <BoardGrid board={board} entryByName={entryByName} onOpen={setTarget} />
          {/* Time à esquerda e as categorias em 11 × 2, como na imagem; no celular a faixa rola na horizontal. */}
          <div className="relative flex flex-wrap items-start gap-x-10 gap-y-6 overflow-x-auto pb-2 pl-1 pt-1">
            <section aria-labelledby="quadro-time">
              <h2 id="quadro-time" className="mb-1 text-center font-reading text-sm font-semibold text-ink">Time</h2>
              <ul className="grid grid-cols-3">
                {Array.from({ length: TEAM_SIZE }, (_, slot) => {
                  const entry = entryByName.get(board.team[slot]);
                  const shiny = isShinySlot(board, { kind: 'team', slot });
                  // Um espaço vazio só abre depois dos preenchidos: o time não fica com buracos.
                  const index = Math.min(slot, board.team.length);
                  return (
                    <li key={slot} className="-ml-[1.5px] -mt-[1.5px]">
                      <Tile label={`Time, espaço ${slot + 1}`} onClick={() => setTarget({ kind: 'team', slot: index })} ariaValue={slotName(entry, shiny)}>
                        <SlotSprite entry={entry} size={62} style={board.style} shiny={shiny} />
                      </Tile>
                    </li>
                  );
                })}
              </ul>
            </section>
            <ul aria-label="Categorias" className="grid min-w-0 shrink-0 grid-cols-[repeat(11,88px)] gap-x-2 gap-y-4">
              {BOARD_CATEGORIES.map((category) => (
                <CategoryTile
                  key={category.id}
                  category={category}
                  value={board.categories[category.id]}
                  style={board.style}
                  shiny={isShinySlot(board, { kind: 'category', id: category.id })}
                  entryByName={entryByName}
                  onOpen={setTarget}
                />
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-soft">Carregando Pokémon...</p>
      )}

      <footer className="border-t border-ink-soft/25 pt-4">
        <button type="button" onClick={() => setShowDev(true)} className="btn-outline">
          Ver os favoritos do dev
        </button>
      </footer>
      {showDev && <DevFavoritesViewer onClose={() => setShowDev(false)} />}

      {picker && (
        <FavoritePickerDialog
          title={picker.title}
          kind={picker.kind ?? 'pokemon'}
          candidates={picker.candidates}
          value={picker.value}
          empty={picker.empty}
          shiny={isShinySlot(board, target)}
          onToggleShiny={picker.lockedShiny ? undefined : () => store.set(toggleShiny(store.get(), target))}
          onPick={pick}
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
