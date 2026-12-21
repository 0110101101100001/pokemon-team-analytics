import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { measureElement } from '@tanstack/react-virtual';
import PokemonCard from './PokemonCard';
import PokemonListRow, { LIST_ROW_HEIGHT, PokemonListHeader } from './PokemonListRow';
import GenerationNav, { GENERATION_SECTIONS, jumpBarHeight, listenForInterrupt } from './GenerationNav';
import GenerationPlate from './GenerationPlate';
import { COMPARE_LIMIT } from '../utils/compare';
import { formatSlug } from '../utils/filters';
import { statsOf } from '../utils/pokedexView';
import EmptyState from './EmptyState';
import { useWindowRows } from '../hooks/useWindowRows';
import { useGridSprite } from '../hooks/useGridSprite';
import { prefetchSprite } from '../utils/spriteFit';
import { getHeaderHeight, useHeaderHeight } from './layout/headerHeight';
import { prefersReducedMotion } from '../utils/motion';

// Até o lg, colunas fixas por breakpoint (md, e 360px: no celular duas colunas, uma abaixo de 360px). Do lg em diante
// (DESKTOP) o número sai da largura da grade, como um repeat(auto-fill, minmax(210px, 1fr)) com 16px de vão: 5 colunas
// a 1280px, 6 a 1600px, 7 a partir de 1920px (o contêiner para em 1680px). A conta fica no JS porque a grade é
// virtualizada em linhas e precisa saber quantos cards vão em cada uma.
const DESKTOP = 0;
export const DESKTOP_QUERY = '(min-width: 1024px)';
const COLUMN_QUERIES = [[DESKTOP_QUERY, DESKTOP], ['(min-width: 768px)', 3], ['(min-width: 360px)', 2]];
const CARD_MIN_WIDTH = 210;
const CARD_GAP = 16;
const columnsForWidth = (width) => Math.max(1, Math.floor((width + CARD_GAP) / (CARD_MIN_WIDTH + CARD_GAP)));
// Os primeiros cards aparecem logo na abertura: os sprites deles não esperam o lazy loading.
export const PRIORITY_CARDS = 10;
// Folga entre o header (e a barra de gerações, quando aparece) e a linha de destino de um salto.
const JUMP_GAP = 8;
const OVERSCAN_ROWS = 3;
// Linhas além das montadas cujos sprites já são baixados: as de baixo (para onde a rolagem costuma ir) e as de cima.
const PREFETCH_AHEAD = 6;
const PREFETCH_BEHIND = 2;
// Altura estimada de uma linha ainda não medida: o card da grade ou a linha da lista.
const ESTIMATE = { grid: 300, list: LIST_ROW_HEIGHT };
// No salto pelo índice, quantas telas antes do alvo a rolagem passa a ser suave.
const SMOOTH_SCREENS = 2;
// Duração da transição do header ao recolher (AppHeader), mais uma folga.
const HEADER_SETTLE_MS = 260;

function readColumns() {
  if (typeof window === 'undefined' || !window.matchMedia) return 1;
  return COLUMN_QUERIES.find(([query]) => window.matchMedia(query).matches)?.[1] ?? 1;
}

function subscribeColumns(onChange) {
  const lists = COLUMN_QUERIES.map(([query]) => window.matchMedia(query));
  lists.forEach((list) => list.addEventListener('change', onChange));
  return () => lists.forEach((list) => list.removeEventListener('change', onChange));
}

/** Colunas da grade: pelo breakpoint até o lg; dali em diante (`desktop`), pela largura medida de `ref`. */
function useGridColumns(ref) {
  const byQuery = useSyncExternalStore(subscribeColumns, readColumns, () => 1);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || byQuery !== DESKTOP) return undefined;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, byQuery]);
  if (byQuery !== DESKTOP) return { columns: byQuery, desktop: false };
  return { columns: width > 0 ? columnsForWidth(width) : 5, desktop: true };
}

/**
 * Distância do topo da grade ao topo do documento. Muda quando o header recolhe ou quando
 * aparecem filtros e avisos acima dela; a altura do documento muda junto, daí o observer no body.
 */
function useDocumentOffset(ref) {
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = () => setOffset(node.getBoundingClientRect().top + window.scrollY);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [ref]);
  return offset;
}

/**
 * Posição do primeiro Pokémon de cada geração na lista, para a barra de gerações.
 * Só faz sentido na ordem nacional: se as espécies não vierem em ordem de geração
 * (Pokédex regional, coleções, busca por relevância), devolve null. As formas ficam junto da espécie e não contam.
 */
function generationStarts(list) {
  const starts = [];
  let current = 0;
  for (let index = 0; index < list.length; index += 1) {
    const { isForm, generation } = list[index];
    if (isForm || generation === current) continue;
    if (generation < current) return null;
    current = generation;
    starts.push({ generation, index });
  }
  return starts.length > 1 ? starts : null;
}

const REGION_OF = new Map(GENERATION_SECTIONS.map(({ generation, name }) => [generation, name]));
// Altura estimada da placa de geração ainda não medida: compacta no celular, ~130px com as silhuetas.
const plateEstimate = () => (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 639px)').matches ? 52 : 60);

/**
 * Linhas da grade virtualizada. Na ordem nacional (`starts`), a lista é separada por região como em Rumo à Liga: cada
 * geração abre com uma linha de título ("Kanto") e os cards dela começam em uma linha nova. Sem `starts`, só cards.
 * Cada linha: { kind: 'heading' | 'cards', generation, first, end, closes } (cards de `first` até `end`, sem incluir;
 * `closes`: última linha de uma região seguida de outra, que leva o espaço entre as regiões).
 */
function buildRows(list, columns, starts) {
  const total = list.length;
  const segments = starts
    ? starts.map((start, i) => ({ generation: start.generation, from: i === 0 ? 0 : start.index, to: starts[i + 1]?.index ?? total }))
    : [{ generation: null, from: 0, to: total }];
  const rows = [];
  segments.forEach(({ generation, from, to }, segment) => {
    if (generation) {
      rows.push({ kind: 'heading', generation, first: from, end: from, plate: { count: to - from } });
    }
    for (let first = from; first < to; first += columns) {
      const end = Math.min(first + columns, to);
      rows.push({ kind: 'cards', generation, first, end, closes: end === to && segment < segments.length - 1 });
    }
  });
  return rows;
}

/** Linha de cada card: rowOf[índice do card] = índice da linha. */
function cardRows(rows, total) {
  const rowOf = new Int32Array(total);
  rows.forEach((row, index) => {
    for (let card = row.first; card < row.end; card += 1) rowOf[card] = index;
  });
  return rowOf;
}


function PokemonGrid({
  pokemonList,
  selectedName,
  onSelect,
  favorites,
  onToggleFavorite,
  comparedSet,
  onToggleCompare,
  suggestion = null,
  onClearSearch,
  view = 'grid',
  sort,
  onSortChange,
  anchor = null,
  showGenerations = false,
  baseStats = null,
  registered = null,
  onToggleRegistered,
}) {
  const compareFull = (comparedSet?.size ?? 0) >= COMPARE_LIMIT;
  const sectionRef = useRef(null);
  const { columns: gridColumns, desktop } = useGridColumns(sectionRef);
  const list = view === 'list';
  const columns = list ? 1 : gridColumns;
  const listRef = useRef(null);
  const scrollMargin = useDocumentOffset(listRef);
  // Altura medida de uma linha: estimativa das que ainda não foram montadas, para o salto cair no lugar certo.
  // (Grade e Lista remontam a grade: a seção usa o modo como chave.)
  const rowHeightRef = useRef(ESTIMATE[view] ?? ESTIMATE.grid);
  // Primeiro card visível, para manter a posição quando o número de colunas muda (rotação, janela redimensionada).
  const anchorRef = useRef(0);

  const total = pokemonList.length;
  const starts = useMemo(() => (showGenerations ? generationStarts(pokemonList) : null), [showGenerations, pokemonList]);
  const rows = useMemo(() => buildRows(pokemonList, columns, starts), [pokemonList, columns, starts]);
  const rowOf = useMemo(() => cardRows(rows, total), [rows, total]);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const startOf = useMemo(() => new Map((starts ?? []).map((start) => [start.generation, start.index])), [starts]);
  const availableGenerations = useMemo(() => new Set(startOf.keys()), [startOf]);
  const barHeight = starts ? jumpBarHeight() : 0;
  // O destino de um salto para logo abaixo do header e da barra de gerações (as alturas mudam ao recolher).
  const scrollPaddingStart = useHeaderHeight() + barHeight + JUMP_GAP;

  // Geração do primeiro card logo abaixo do header e da barra: vem do próprio virtualizador, que já é avisado a cada
  // rolagem (a grade é virtualizada, então não há marcadores montados para um IntersectionObserver observar).
  // O estado só muda quando a geração muda.
  const [currentGeneration, setCurrentGeneration] = useState(1);
  const barHeightRef = useRef(barHeight);
  barHeightRef.current = barHeight;
  // Geração tocada na barra durante o salto: enquanto houver uma, a rolagem não muda o destaque (o salto passa pelas
  // regiões do meio, e a barra piscaria nelas).
  const lockedGenerationRef = useRef(null);
  const generationAt = useCallback((instance) => {
    const offset = (instance.scrollOffset ?? 0) + getHeaderHeight() + barHeightRef.current + JUMP_GAP + 2;
    const row = instance.getVirtualItemForOffset(offset)?.index ?? 0;
    return rowsRef.current[row]?.generation ?? 1;
  }, []);

  // Opções estáveis: a lib refaz as medidas de todas as linhas quando getItemKey muda de referência.
  const getItemKey = useCallback((index) => {
    const row = rows[index];
    if (!row) return index;
    return row.kind === 'heading' ? `geracao-${row.generation}` : pokemonList[row.first]?.name ?? index;
  }, [rows, pokemonList]);
  const estimateSize = useCallback((index) => (rowsRef.current[index]?.kind === 'heading' ? plateEstimate() : rowHeightRef.current), []);
  // Ao montar uma linha, a lib a mede com getBoundingClientRect, que força o layout da página inteira a cada
  // linha nova e trava a rolagem no celular. Na montagem vale a altura já conhecida; o ResizeObserver
  // entrega a medida real logo depois do layout, sem forçá-lo.
  const measureRow = useCallback((element, entry, instance) => {
    if (!entry) {
      const key = instance.options.getItemKey(instance.indexFromElement(element));
      return instance.itemSizeCache.get(key) ?? rowHeightRef.current;
    }
    const height = measureElement(element, entry, instance);
    // Só as linhas de cards servem de estimativa para as outras; o título tem a sua.
    if (height > 0 && element.dataset.kind === 'cards') rowHeightRef.current = height;
    return height;
  }, []);

  const virtualizer = useWindowRows({
    count: rows.length,
    estimateSize,
    overscan: OVERSCAN_ROWS,
    scrollMargin,
    scrollPaddingStart,
    getItemKey,
    measureElement: measureRow,
    onChange: (instance) => {
      const currentRows = rowsRef.current;
      if (instance.range) anchorRef.current = currentRows[instance.range.startIndex]?.first ?? 0;
      if (!barHeightRef.current || lockedGenerationRef.current != null) return;
      setCurrentGeneration(generationAt(instance));
    },
  });

  // Durante o salto, a correção de rolagem da lib (linhas medidas acima da tela) interromperia a rolagem suave;
  // a posição é acertada no fim, de uma vez.
  const jumpingRef = useRef(false);
  virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (item, _delta, instance) =>
    !jumpingRef.current && item.start < instance.getScrollOffset() + instance.scrollAdjustments;

  // Troca de Grade para Lista (ou o contrário): a grade remonta, e o card que estava no topo volta à mesma altura da
  // tela. `anchor`: { index, top } do primeiro card visível antes da troca.
  useLayoutEffect(() => {
    if (!anchor || window.scrollY <= scrollMargin) return;
    // Primeiro para perto (a linha no topo), depois o ajuste fino quando o card estiver montado.
    const [offset] = virtualizer.getOffsetForIndex(rowOf[anchor.index] ?? 0, 'start') ?? [null];
    if (offset == null) return;
    window.scrollTo({ top: offset, behavior: 'instant' });
    let frames = 0;
    const settle = () => {
      const card = listRef.current?.querySelector(`[data-card-index="${anchor.index}"]`);
      if (card) {
        const delta = card.getBoundingClientRect().top - anchor.top;
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
        return;
      }
      if ((frames += 1) < 10) requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
    // Só na montagem: a âncora vale para a troca que remontou a grade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sprites das linhas logo fora das montadas, para o card já chegar com a imagem.
  const gridSprite = useGridSprite();
  const mounted = virtualizer.getVirtualItems();
  const firstMounted = mounted[0]?.index ?? 0;
  const lastMounted = mounted.at(-1)?.index ?? -1;
  useEffect(() => {
    const prefetchRow = (index) => {
      const row = rows[index];
      if (row?.kind !== 'cards') return;
      for (let card = row.first; card < row.end; card += 1) {
        const { id, number } = pokemonList[card];
        prefetchSprite(gridSprite(id ?? number).src);
      }
    };
    for (let index = lastMounted + 1; index <= lastMounted + PREFETCH_AHEAD; index += 1) prefetchRow(index);
    for (let index = firstMounted - 1; index >= firstMounted - PREFETCH_BEHIND; index -= 1) prefetchRow(index);
  }, [firstMounted, lastMounted, rows, pokemonList, gridSprite]);

  const lastColumns = useRef(columns);
  useLayoutEffect(() => {
    if (lastColumns.current === columns) return;
    lastColumns.current = columns;
    if (window.scrollY > scrollMargin) {
      virtualizer.scrollToIndex(rowOf[anchorRef.current] ?? 0, { align: 'start' });
    }
  }, [columns, scrollMargin, virtualizer, rowOf]);

  // Salto pelo índice: rola até a linha do card e, quando a rolagem termina, acerta a posição (as linhas
  // medidas no caminho podem ter outra altura) e põe o foco no card. Longe do alvo (no celular, a Pokédex tem
  // centenas de milhares de pixels), pula direto para perto dele e só as últimas telas rolam suave.
  // O salto para o primeiro Pokémon de uma geração para no título da região, logo acima dele.
  // `onFinish` (opcional) é chamado quando a posição está acertada de vez, depois do reajuste do header.
  const jumpTo = useCallback((index, onFinish) => {
    let row = rowOf[index] ?? 0;
    if (rows[row - 1]?.kind === 'heading' && rows[row].first === index) row -= 1;
    const [top] = virtualizer.getOffsetForIndex(row, 'start') ?? [0];
    const reduceMotion = prefersReducedMotion();
    const settle = () => {
      jumpingRef.current = false;
      virtualizer.scrollToIndex(row, { align: 'start' });
      // No celular o header ainda está recolhendo (200ms) quando a rolagem termina: com a altura nova, acerta de novo.
      const headerHeight = getHeaderHeight();
      setTimeout(() => {
        if (getHeaderHeight() !== headerHeight) virtualizer.scrollToIndex(row, { align: 'start' });
        if (onFinish) requestAnimationFrame(onFinish);
      }, HEADER_SETTLE_MS);
      // A linha do card só é montada depois que a grade reage à rolagem: tenta por alguns quadros.
      let frames = 0;
      const focusCard = () => {
        const button = listRef.current?.querySelector(`[data-card-index="${index}"] button`);
        if (button) button.focus({ preventScroll: true });
        else if ((frames += 1) < 30) requestAnimationFrame(focusCard);
      };
      requestAnimationFrame(focusCard);
    };
    if (reduceMotion || Math.abs(window.scrollY - top) < 2) {
      window.scrollTo({ top, behavior: 'instant' });
      settle();
      return;
    }
    const smoothSpan = SMOOTH_SCREENS * window.innerHeight;
    const distance = top - window.scrollY;
    if (Math.abs(distance) > smoothSpan) window.scrollTo({ top: top - Math.sign(distance) * smoothSpan, behavior: 'instant' });
    const fallback = setTimeout(done, 1200);
    function done() {
      clearTimeout(fallback);
      window.removeEventListener('scrollend', done);
      settle();
    }
    jumpingRef.current = true;
    window.addEventListener('scrollend', done, { once: true });
    window.scrollTo({ top, behavior: 'smooth' });
  }, [rows, rowOf, virtualizer]);

  // A barra mostra a geração tocada na hora e fica nela até o salto terminar; um gesto do usuário no meio do caminho
  // (roda, toque, tecla) devolve a barra à rolagem.
  const selectGeneration = useCallback((generation) => {
    lockedGenerationRef.current = generation;
    setCurrentGeneration(generation);
    let stopListening = () => {};
    const unlock = () => {
      if (lockedGenerationRef.current == null) return;
      lockedGenerationRef.current = null;
      stopListening();
      setCurrentGeneration(generationAt(virtualizer));
    };
    stopListening = listenForInterrupt(unlock);
    jumpTo(startOf.get(generation), unlock);
  }, [jumpTo, startOf, generationAt, virtualizer]);

  const gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;

  return (
    <section ref={sectionRef} className="w-full">
      {starts && (
        <GenerationNav
          available={availableGenerations}
          current={currentGeneration}
          onSelect={selectGeneration}
        />
      )}

      {list && total > 0 && onSortChange && (
        <PokemonListHeader
          sort={sort}
          onSortChange={onSortChange}
          className="sticky z-10 mb-2"
          style={{ top: `calc(var(--app-header-h, 0px) + ${barHeight}px)` }}
        />
      )}

      {total === 0 ? (
        <EmptyState
          className="py-24"
          copy={suggestion ? 'pokedexSuggestion' : 'pokedexSearch'}
          values={suggestion ? { sugestao: formatSlug(suggestion) } : undefined}
          action={onClearSearch ? { onClick: onClearSearch } : undefined}
        />
      ) : (
        // Só as linhas perto da tela ficam montadas; o contêiner tem a altura da grade inteira.
        <div ref={listRef} className="relative [overflow-anchor:none]" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = rows[item.index];
            const position = { transform: `translateY(${item.start - scrollMargin}px)` };
            if (row.kind === 'heading') {
              return (
                // Sem espaço em cima: ele fica na última linha da região anterior, e o salto para a região para no título.
                <div
                  key={item.key}
                  ref={virtualizer.measureElement}
                  data-index={item.index}
                  data-kind="heading"
                  className="absolute inset-x-0 top-0 pb-3 sm:pb-4"
                  style={position}
                >
                  <GenerationPlate
                    generation={row.generation}
                    region={REGION_OF.get(row.generation)}
                    count={row.plate.count}
                  />
                </div>
              );
            }
            const first = row.first;
            return (
              <div
                key={item.key}
                ref={virtualizer.measureElement}
                data-index={item.index}
                data-kind="cards"
                // A última linha de cada região leva o espaço até a próxima, como entre as regiões de Rumo à Liga.
                className={`absolute inset-x-0 top-0 grid ${list ? 'pb-2' : 'gap-3 pb-3 sm:gap-4 sm:pb-4'} ${row.closes ? '!pb-8 sm:!pb-10' : ''}`}
                style={{ gridTemplateColumns, ...position }}
              >
                {pokemonList.slice(first, row.end).map(({ name, id, number, types }, offset) => (list ? (
                  <PokemonListRow
                    key={name}
                    index={first + offset}
                    pokemon={name}
                    id={id}
                    number={number}
                    types={types}
                    stats={statsOf(baseStats, id)}
                    isSelected={selectedName === name}
                    registered={registered ? registered.has(name) : null}
                    onToggleRegistered={onToggleRegistered}
                    isFavorite={favorites?.has(name) ?? false}
                    onSelect={onSelect}
                    onToggleFavorite={onToggleFavorite}
                    isCompared={comparedSet?.has(name) ?? false}
                    compareFull={compareFull}
                    onToggleCompare={onToggleCompare}
                    pole={sort === 'speed' && first + offset === 0}
                  />
                ) : (
                  <PokemonCard
                    key={name}
                    index={first + offset}
                    priority={first + offset < PRIORITY_CARDS}
                    pokemon={name}
                    id={id}
                    number={number}
                    types={types}
                    desktop={desktop}
                    isSelected={selectedName === name}
                    registered={registered ? registered.has(name) : null}
                    onToggleRegistered={onToggleRegistered}
                    isFavorite={favorites?.has(name) ?? false}
                    onSelect={onSelect}
                    onToggleFavorite={onToggleFavorite}
                    isCompared={comparedSet?.has(name) ?? false}
                    compareFull={compareFull}
                    onToggleCompare={onToggleCompare}
                    pole={sort === 'speed' && first + offset === 0}
                  />
                )))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
export default memo(PokemonGrid);
