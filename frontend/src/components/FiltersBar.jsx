import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Scale, Search, SlidersHorizontal, TriangleAlert, X } from 'lucide-react';
import GameOptions from './GameOptions';
import { BrushUnderline } from './InkDecor';
import {
  HEADER_BUTTON_CLASS, HeaderSegmented, HeaderSelect, OPTION_CLASS, TEXT_INPUT_BASE, TEXT_INPUT_CLASS,
} from './layout/HeaderControls';
import { GAMES } from '../data/games';
import { TYPE_NAMES, fetchAbilityNames, fetchMoveNames } from '../services/api';
import { FIXED_FILTERS, GENERATIONS, championsFilter, createFilter, eggGroupLabel, filterKey, filterLabel, formatSlug } from '../utils/filters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { SORTS } from '../utils/pokedexView';
import ViewToggle from './layout/ViewToggle';
import BottomSheet from './layout/BottomSheet';
import { useTypeNames } from '../i18n/typeLanguage';
import { usePreferences } from '../preferences/usePreferences';
import { useChampionsFormats } from '../hooks/useChampionsFormats';

// No celular os selects de filtro dividem a linha em três (6 colunas, 2 cada); do sm em diante, uma coluna cada.
// Em uma linha só (xl), todos os selects com a mesma largura: os sublinhados ficam do mesmo tamanho.
const NARROW = 'col-span-2 sm:col-span-1 xl:w-40 xl:shrink-0';

const SEARCH_DEBOUNCE_MS = 150;

const SCOPES = [
  { value: 'national', label: 'Nacional' },
  { value: 'regional', label: 'Regional' },
];

/**
 * Campo com sugestões (datalist) para listas longas. As opções só são buscadas no primeiro foco.
 * Adiciona o filtro ao escolher uma sugestão ou ao pressionar Enter com um nome válido.
 */
// O campo com datalist ganha uma seta nativa à direita, desenhada por cima do texto; fica escondida,
// e o espaço à direita é reservado para o indicador de carregamento.
const SUGGEST_INPUT_CLASS = `${TEXT_INPUT_BASE} pr-9 text-ellipsis [&::-webkit-calendar-picker-indicator]:!hidden`;

const SuggestInput = memo(function SuggestInput({ id, label, placeholder, loadOptions, onPick }) {
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [value, setValue] = useState('');

  const slugByLabel = useMemo(
    () => new Map((options ?? []).map((slug) => [formatSlug(slug).toLowerCase(), slug])),
    [options],
  );

  const handleFocus = useCallback(() => {
    if (options || loading) return;
    setLoading(true);
    loadOptions().then(setOptions).catch(() => setOptions([])).finally(() => setLoading(false));
  }, [options, loading, loadOptions]);

  const commit = useCallback((raw) => {
    const slug = slugByLabel.get(raw.trim().toLowerCase());
    if (!slug) return false;
    onPick(slug);
    setValue('');
    return true;
  }, [slugByLabel, onPick]);

  const handleChange = useCallback((e) => {
    const next = e.target.value;
    setValue(next);
    // Escolher uma sugestão da datalist não gera inputType (Chrome) ou gera insertReplacementText (Firefox).
    const inputType = e.nativeEvent.inputType;
    if (!inputType || inputType === 'insertReplacementText') commit(next);
  }, [commit]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit(value);
    }
  }, [commit, value]);

  return (
    <label className="relative block w-full min-w-0">
      <Search className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-4 h-4 text-header-ink/85" aria-hidden="true" />
      <input
        type="text"
        list={id}
        value={value}
        onFocus={handleFocus}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={label}
        aria-busy={loading}
        autoComplete="off"
        className={SUGGEST_INPUT_CLASS}
      />
      {loading && (
        <Loader2
          className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-header-ink/85"
          aria-label="carregando sugestões"
        />
      )}
      <datalist id={id}>
        {options?.map((slug) => <option key={slug} value={formatSlug(slug)} />)}
      </datalist>
    </label>
  );
});

/**
 * Geração (ou o jogo da Pokédex regional) e Tipo: os mesmos selects na barra do header (sm+) e no sheet de filtros do
 * celular. `itemClassName` vai em cada um.
 */
function ScopeSelects({ regional, gameId, onGameChange, onAddFilter, typesFull, itemClassName }) {
  const { typeLabel } = useTypeNames();
  const handleSelect = useCallback((type) => (e) => {
    if (e.target.value) onAddFilter(createFilter(type, e.target.value));
    e.target.value = '';
  }, [onAddFilter]);
  const handleGame = useCallback((e) => onGameChange(e.target.value), [onGameChange]);

  return (
    <>
      {regional ? (
        <HeaderSelect label="Jogo da Pokédex regional" value={gameId} onChange={handleGame} className={itemClassName}>
          <GameOptions games={GAMES} />
        </HeaderSelect>
      ) : (
        <HeaderSelect label="Filtrar por geração" placeholder="Geração" onChange={handleSelect('generation')} className={itemClassName}>
          {GENERATIONS.map((gen) => (
            <option key={gen.value} value={gen.value} className={OPTION_CLASS}>{gen.label}</option>
          ))}
        </HeaderSelect>
      )}

      {/* Com dois tipos escolhidos o select trava: para trocar, tira-se um nos filtros ativos. */}
      <HeaderSelect
        label={typesFull ? 'Filtrar por tipo (já há dois tipos; tire um nos filtros ativos para trocar)' : 'Filtrar por tipo'}
        placeholder={typesFull ? 'Tipos: 2 de 2' : 'Tipo'}
        onChange={handleSelect('type')}
        disabled={typesFull}
        className={itemClassName}
      >
        {TYPE_NAMES.map((type) => (
          <option key={type} value={type} data-type={type} className={OPTION_CLASS}>{typeLabel(type)}</option>
        ))}
      </HeaderSelect>
    </>
  );
}

/**
 * Filtros do celular em bottom sheet, nas cores do header: Geração (ou jogo) e Tipo, os filtros avançados e os
 * filtros ativos, com Limpar e Aplicar. Os filtros valem na hora, como na barra; Aplicar só fecha o sheet.
 */
function FiltersSheet({ onClose, regional, gameId, onGameChange, onAddFilter, typesFull, eggGroups, activeFilters, onRemoveFilter, onClearFilters, special, onToggleSpecial }) {
  const { typeLabel } = useTypeNames();
  const formsShown = usePreferences().values.show_forms;
  const firstRef = useRef(null);
  return (
    <BottomSheet label="Filtros" onClose={onClose} initialFocusRef={firstRef} className="bg-header text-header-ink">
      <div className="px-4 pb-2">
        <h2 ref={firstRef} tabIndex={-1} className="mb-2 font-serif text-lg font-bold focus:outline-none">Filtros</h2>
        <div className="grid grid-cols-2 gap-2">
          <ScopeSelects regional={regional} gameId={gameId} onGameChange={onGameChange} onAddFilter={onAddFilter} typesFull={typesFull} itemClassName="" />
        </div>
        <AdvancedFiltersComponent eggGroups={eggGroups} onAddFilter={onAddFilter} activeFilters={activeFilters} onRemoveFilter={onRemoveFilter} special={special} onToggleSpecial={onToggleSpecial} />

        {activeFilters.length > 0 && (
          <ul aria-label="Filtros ativos" className="mt-3 flex flex-wrap gap-1.5">
            {activeFilters.map((filter) => {
              const key = filterKey(filter);
              const label = filterLabel(filter, typeLabel, { formsShown });
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => onRemoveFilter(key)}
                    aria-label={`Remover ${label}`}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] border-header-ink/55 bg-header-solid px-3 font-reading text-sm text-header-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-pistachio/70"
                  >
                    {label}
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClearFilters} disabled={activeFilters.length === 0} className={`${HEADER_BUTTON_CLASS} flex-1 disabled:cursor-not-allowed disabled:opacity-50`}>
            Limpar
          </button>
          <button type="button" onClick={onClose} className={`${HEADER_BUTTON_CLASS} flex-1 border-paint-pistachio font-semibold`}>
            Aplicar
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

const isTypingTarget = (element) =>
  element instanceof HTMLElement && (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));

/**
 * Atalho "/": põe o foco na busca da Pokédex. Ignorado com modificadores, enquanto se digita em outro campo e com um
 * diálogo aberto (ficha, configurações, sheet), para a tecla continuar escrevendo onde a pessoa está.
 */
function useSlashFocus(inputRef) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (isTypingTarget(event.target) || document.querySelector('[aria-modal="true"]')) return;
      const input = inputRef.current;
      if (!input || !input.offsetParent) return;
      event.preventDefault();
      input.focus();
      input.select();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [inputRef]);
}

/** Dica do atalho dentro da busca, só no desktop e com o campo vazio e fora de foco. */
function SlashHint() {
  return (
    <kbd
      aria-hidden="true"
      className="pointer-events-none absolute right-1.5 top-1/2 hidden h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-sm border border-[color:var(--kbd-border)] px-1.5 font-mono text-xs leading-none text-[color:var(--kbd-text)] lg:inline-flex lg:peer-focus:hidden"
    >
      /
    </kbd>
  );
}

function FiltersBar({
  initialQuery = '',
  onSearchChange,
  onAddFilter,
  scope,
  onScopeChange,
  gameId,
  onGameChange,
  advancedOpen,
  advancedCount,
  onToggleAdvanced,
  sort,
  onSortChange,
  view,
  onViewChange,
  compact = false,
  typesFull = false,
  activeFilters = [],
  onRemoveFilter,
  onClearFilters,
  eggGroups = [],
  compareSelecting = false,
  onToggleCompareSelecting,
  special = null,
  onToggleSpecial,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  // A barra é desmontada ao sair da aba Pokédex; `initialQuery` devolve o texto da busca na volta.
  const [query, setQuery] = useState(initialQuery);
  // O campo responde a cada tecla; a lista só é refiltrada quando a digitação pausa.
  // Esvaziar o campo propaga na hora, para limpar a busca sem esperar.
  const debouncedQuery = useDebouncedValue(query, query ? SEARCH_DEBOUNCE_MS : 0);
  useEffect(() => { onSearchChange(debouncedQuery); }, [debouncedQuery, onSearchChange]);

  const handleSearch = useCallback((e) => setQuery(e.target.value), []);

  const handleSort = useCallback((e) => onSortChange(e.target.value), [onSortChange]);
  const searchRef = useRef(null);
  useSlashFocus(searchRef);

  // Celular: recorte e busca em uma linha e, na de baixo, Filtros (o sheet com Geração, Tipo e os avançados), Ordenar
  // e Grade/Lista. De sm a xl: recorte e busca em uma linha e, na de baixo, Geração, Tipo, Avançados, Ordenar e Grade/Lista, para a busca
  // nunca ficar espremida. No celular essa segunda linha se recolhe ao rolar (`compact`), a não ser que os filtros
  // avançados estejam abertos. xl+ (1280px): tudo em uma linha só; abaixo disso a busca ficaria espremida (os wrappers viram `contents` e somem do layout).
  const filtersHidden = compact && !advancedOpen;
  const regional = scope === 'regional';

  return (
    <div className="flex w-full flex-col xl:flex-row xl:items-center xl:gap-4">
      <div className="flex items-center gap-1.5 sm:gap-2 xl:contents">
        <HeaderSegmented label="Recorte da Pokédex" options={SCOPES} value={scope} onChange={onScopeChange} className="shrink-0" />
        <label data-toolbar-search className="relative w-full min-w-0 xl:max-w-[520px] xl:flex-[1_1_360px]">
          <Search className="absolute left-1 top-1/2 -translate-y-1/2 w-4 h-4 text-header-ink/85" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            aria-keyshortcuts="/"
            className={`${TEXT_INPUT_CLASS} peer lg:pr-9`}
            placeholder={regional ? 'Nome ou número regional...' : 'Nome ou número...'}
            aria-label={`Pesquisar Pokémon por nome ou número da Pokédex ${regional ? 'regional' : 'nacional'}`}
            value={query}
            onChange={handleSearch}
          />
          {!query && <SlashHint />}
        </label>
      </div>

      <div
        className={`flex items-center gap-1.5 transition-[max-height,opacity,margin] sm:grid duration-200 motion-reduce:transition-none max-sm:overflow-hidden sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(0,1fr)_auto_auto] sm:gap-2 sm:max-xl:mt-2 xl:ml-auto xl:flex xl:gap-3 ${
          filtersHidden ? 'max-sm:invisible max-sm:mt-0 max-sm:max-h-0 max-sm:opacity-0' : 'max-sm:mt-0.5 max-sm:max-h-[5.25rem]'
        }`}
      >
      <ScopeSelects
        regional={regional}
        gameId={gameId}
        onGameChange={onGameChange}
        onAddFilter={onAddFilter}
        typesFull={typesFull}
        itemClassName={`max-sm:hidden ${NARROW}`}
      />

      <button
        type="button"
        onClick={(event) => {
          event.currentTarget.focus();
          setSheetOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={sheetOpen}
        aria-label={activeFilters.length ? `Filtros (${activeFilters.length} ativos)` : 'Filtros'}
        className={`${HEADER_BUTTON_CLASS} shrink-0 px-3 sm:hidden`}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        Filtros
        {activeFilters.length > 0 && (
          <span className="rounded-full bg-[color:var(--header-accent-text,var(--paint-pistachio))] px-1.5 font-mono text-xs font-bold tabular-nums text-header">
            {activeFilters.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={onToggleAdvanced}
        aria-expanded={advancedOpen}
        aria-controls="advanced-filters"
        aria-label={advancedCount > 0 ? `Filtros avançados (${advancedCount} ativos)` : 'Filtros avançados'}
        className={`${HEADER_BUTTON_CLASS} col-span-2 px-2 max-sm:hidden sm:col-span-1 sm:px-3 xl:shrink-0 ${advancedOpen ? 'border-paint-pistachio' : ''}`}
      >
        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        Avançados
        {/* Texto pequeno: o tema pode trocar o tom de destaque do header por um com contraste (--header-accent-text). */}
        {advancedCount > 0 && (
          <span className="font-mono text-xs font-bold tabular-nums text-[color:var(--header-accent-text,var(--paint-pistachio))]">
            {advancedCount}
          </span>
        )}
        <BrushUnderline color="var(--header-underline)" active={advancedOpen} className="inset-x-3 bottom-1 h-[4px] w-[calc(100%-1.5rem)]" />
      </button>

      <HeaderSelect label="Ordenar Pokémon" value={sort} onChange={handleSort} className="min-w-0 flex-1 sm:col-span-1 xl:w-40 xl:flex-none">
        {SORTS.map((option) => (
          <option key={option.value} value={option.value} className={OPTION_CLASS}>
            {option.value === 'number' ? 'Ordenar: Nº' : option.label}
          </option>
        ))}
      </HeaderSelect>
      <ViewToggle value={view} onChange={onViewChange} className="max-sm:w-[5.5rem] sm:col-span-1" />
      {/* Só em telas de toque (.touch-only): liga o modo de seleção para comparar; com mouse, a balança do card basta. */}
      {onToggleCompareSelecting && (
        <button
          type="button"
          onClick={onToggleCompareSelecting}
          aria-pressed={compareSelecting}
          aria-label="Comparar"
          title="Comparar: marcar Pokémon"
          className={`touch-only ${HEADER_BUTTON_CLASS} w-11 shrink-0 px-0 ${compareSelecting ? 'border-paint-pistachio' : ''}`}
        >
          <Scale className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      </div>

      {sheetOpen && (
        <FiltersSheet
          onClose={() => setSheetOpen(false)}
          regional={regional}
          gameId={gameId}
          onGameChange={onGameChange}
          onAddFilter={onAddFilter}
          typesFull={typesFull}
          eggGroups={eggGroups}
          activeFilters={activeFilters}
          onRemoveFilter={onRemoveFilter}
          onClearFilters={onClearFilters}
          special={special}
          onToggleSpecial={onToggleSpecial}
        />
      )}
    </div>
  );
}

// Selects de valores fixos do painel avançado, na ordem de exibição. Região: sem as formas na grade, o filtro mostra
// as espécies que têm a forma (`speciesLabel` e `speciesPlaceholder`).
const FIXED_SELECTS = [
  {
    type: 'region',
    label: 'Filtrar por forma regional',
    placeholder: 'Forma regional',
    speciesLabel: 'Filtrar pelos Pokémon com forma regional',
    speciesPlaceholder: 'Com forma regional',
  },
  { type: 'rarity', label: 'Filtrar por raridade', placeholder: 'Raridade' },
];

// O filtro de builds é um interruptor: o mesmo botão liga e desliga.
const BUILDS_FILTER = createFilter('builds', 'with');
const BUILDS_KEY = filterKey(BUILDS_FILTER);
// Interruptor também: só os Pokémon com macho e fêmea diferentes.
const GENDER_FILTER = createFilter('gender', 'with');
const GENDER_KEY = filterKey(GENDER_FILTER);
// E outro: só os Pokémon revividos de fósseis e as suas evoluções.
const FOSSIL_FILTER = createFilter('fossil', 'with');
const FOSSIL_KEY = filterKey(FOSSIL_FILTER);

// Coleções especiais da Pokédex, no select "Mostrar" dos filtros avançados: trocam a grade pelas fichas delas.
const SPECIAL_VIEWS = [
  { value: 'megas', label: 'Megas e Primais' },
  { value: 'gmax', label: 'Gigantamax' },
];

function AdvancedFiltersComponent({ eggGroups, onAddFilter, activeFilters = [], onRemoveFilter, special = null, onToggleSpecial }) {
  const formsShown = usePreferences().values.show_forms;
  const handleSelect = useCallback((type) => (e) => {
    if (e.target.value) onAddFilter(createFilter(type, e.target.value));
    e.target.value = '';
  }, [onAddFilter]);
  const handleEggGroup = handleSelect('eggGroup');
  const buildsOn = activeFilters.some((filter) => filterKey(filter) === BUILDS_KEY);
  // Estatísticas Smogon: Todos (sem filtro), Com ou Sem; o select mostra o filtro ativo.
  const smogonFilter = activeFilters.find((filter) => filter.type === 'smogon');
  const smogonValue = smogonFilter?.value ?? '';
  const handleSmogon = useCallback((e) => {
    const { value } = e.target;
    if (value) onAddFilter(createFilter('smogon', value));
    else if (smogonFilter) onRemoveFilter?.(filterKey(smogonFilter));
  }, [onAddFilter, onRemoveFilter, smogonFilter]);
  const toggleBuilds = useCallback(
    () => (buildsOn ? onRemoveFilter?.(BUILDS_KEY) : onAddFilter(BUILDS_FILTER)),
    [buildsOn, onAddFilter, onRemoveFilter],
  );
  const genderOn = activeFilters.some((filter) => filterKey(filter) === GENDER_KEY);
  const toggleGender = useCallback(
    () => (genderOn ? onRemoveFilter?.(GENDER_KEY) : onAddFilter(GENDER_FILTER)),
    [genderOn, onAddFilter, onRemoveFilter],
  );
  // "Mostrar: Pokémon" volta para a grade comum; as outras opções ligam a coleção escolhida.
  const handleSpecial = useCallback((e) => {
    const { value } = e.target;
    if (value !== (special ?? '')) onToggleSpecial?.(value || special);
  }, [onToggleSpecial, special]);
  const fossilOn = activeFilters.some((filter) => filterKey(filter) === FOSSIL_KEY);
  const toggleFossil = useCallback(
    () => (fossilOn ? onRemoveFilter?.(FOSSIL_KEY) : onAddFilter(FOSSIL_FILTER)),
    [fossilOn, onAddFilter, onRemoveFilter],
  );

  // Roster do formato ativo do Champions (o VGC); sem dados importados o botão não aparece.
  const championsFormat = useChampionsFormats().formats?.[0] ?? null;
  const championsActive = activeFilters.find((filter) => filter.type === 'champions');
  const toggleChampions = useCallback(
    () => (championsActive ? onRemoveFilter?.(filterKey(championsActive)) : onAddFilter(championsFilter(championsFormat))),
    [championsActive, championsFormat, onAddFilter, onRemoveFilter],
  );

  const addAbility = useCallback((slug) => onAddFilter(createFilter('ability', slug)), [onAddFilter]);
  const addMove = useCallback((slug) => onAddFilter(createFilter('move', slug)), [onAddFilter]);

  return (
    <div id="advanced-filters" className="mt-1.5 border-t border-header-ink/15 pt-1.5">
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2">
        <SuggestInput
          id="ability-options"
          label="Filtrar por habilidade"
          placeholder="Habilidade (ex.: Levitate)"
          loadOptions={fetchAbilityNames}
          onPick={addAbility}
        />
        <SuggestInput
          id="move-options"
          label="Filtrar por golpe que aprende"
          placeholder="Golpe (ex.: Earthquake)"
          loadOptions={fetchMoveNames}
          onPick={addMove}
        />
        <HeaderSelect label="Filtrar por grupo de ovos" placeholder="Grupo de ovos" onChange={handleEggGroup} className="">
          {eggGroups.map((name) => (
            <option key={name} value={name} className={OPTION_CLASS}>{eggGroupLabel(name)}</option>
          ))}
        </HeaderSelect>
      </div>

      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:mt-2 sm:grid-cols-3 sm:gap-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto_auto_auto_auto]">
        <HeaderSelect label="Estatísticas de uso na Smogon" value={smogonValue} onChange={handleSmogon} className="">
          <option value="" className={OPTION_CLASS}>Smogon: Todos</option>
          {FIXED_FILTERS.smogon.map(({ value, option }) => (
            <option key={value} value={value} className={OPTION_CLASS}>Smogon: {option}</option>
          ))}
        </HeaderSelect>
        {FIXED_SELECTS.map(({ type, label, placeholder, speciesLabel, speciesPlaceholder }) => (
          <HeaderSelect
            key={type}
            label={(!formsShown && speciesLabel) || label}
            placeholder={(!formsShown && speciesPlaceholder) || placeholder}
            onChange={handleSelect(type)}
            className=""
          >
            {FIXED_FILTERS[type].map(({ value, option }) => (
              <option key={value} value={value} className={OPTION_CLASS}>{option}</option>
            ))}
          </HeaderSelect>
        ))}
        {onToggleSpecial && (
          <HeaderSelect label="Mostrar na grade" value={special ?? ''} onChange={handleSpecial} className="">
            <option value="" className={OPTION_CLASS}>Mostrar: Pokémon</option>
            {SPECIAL_VIEWS.map(({ value, label }) => (
              <option key={value} value={value} className={OPTION_CLASS}>Mostrar: {label}</option>
            ))}
          </HeaderSelect>
        )}
        {[
          { on: buildsOn, toggle: toggleBuilds, label: 'Com build da Smogon' },
          { on: genderOn, toggle: toggleGender, label: 'Diferença de gênero' },
          { on: fossilOn, toggle: toggleFossil, label: 'Fósseis' },
          ...(championsFormat || championsActive ? [{
            on: Boolean(championsActive),
            toggle: toggleChampions,
            label: championsActive?.label ?? championsFilter(championsFormat).label,
          }] : []),
        ].map(({ on, toggle, label }) => (
          <button
            key={label}
            type="button"
            onClick={toggle}
            aria-pressed={on}
            className={`${HEADER_BUTTON_CLASS} whitespace-nowrap ${on ? 'border-paint-pistachio font-semibold' : ''}`}
          >
            {label}
            <BrushUnderline color="var(--header-underline)" active={on} className="inset-x-3 bottom-1 h-[4px] w-[calc(100%-1.5rem)]" />
          </button>
        ))}
      </div>
    </div>
  );
}

const FILTER_STATUS_ICON = {
  loading: <Loader2 className="w-3 h-3 animate-spin text-umber" aria-label="carregando" />,
  error: <TriangleAlert className="w-3 h-3 text-danger" aria-label="falha ao carregar; filtro ignorado" />,
};

/**
 * Filtros ativos em chips ("Fogo ✕"), só quando há algum, e "Limpar tudo" no fim (`onClear`). No celular da Pokédex o
 * limpar fica no sheet de filtros; `clearOnPhone` mostra o botão também ali (Treinadores, que não tem o sheet igual).
 */
function ActiveFiltersComponent({ activeFilters, filterStatus, onRemoveFilter, onClear, clearOnPhone = false }) {
  const { typeLabel } = useTypeNames();
  const formsShown = usePreferences().values.show_forms;
  if (activeFilters.length === 0) return null;

  return (
    <div aria-label="Filtros ativos" role="group" className="flex items-center gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden">
      <span className="mr-1 font-reading text-sm text-ink-soft max-sm:hidden">Filtros ativos:</span>
      {activeFilters.map((filter) => {
        const key = filterKey(filter);
        const label = filterLabel(filter, typeLabel, { formsShown });
        const status = filterStatus[key];
        const failed = status === 'error';
        return (
          <div
            key={key}
            title={failed ? 'Não foi possível carregar este filtro; está sendo ignorado.' : undefined}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border-[1.5px] py-0.5 pl-2.5 pr-0.5 font-reading text-sm max-sm:py-0 ${
              failed ? 'border-danger/60 text-danger' : 'border-ink/70 text-ink'
            }`}
          >
            {FILTER_STATUS_ICON[status]}
            <span>{label}</span>
            <button
              type="button"
              onClick={() => onRemoveFilter(key)}
              aria-label={`Remover ${label}`}
              className="inline-flex h-5 w-5 items-center justify-center rounded-sm text-umber max-sm:h-11 max-sm:w-9 transition-colors cursor-pointer hover:bg-ink-soft/15 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
            >
              <X className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        );
      })}
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className={`ml-1 shrink-0 cursor-pointer whitespace-nowrap font-reading text-sm text-ink-soft underline decoration-ink-soft/40 underline-offset-2 hover:text-ink hover:decoration-vermilion focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${clearOnPhone ? 'max-sm:min-h-11' : 'max-sm:hidden'}`}
        >
          Limpar tudo
        </button>
      )}
    </div>
  );
}

export const AdvancedFilters = memo(AdvancedFiltersComponent);
export const ActiveFilters = memo(ActiveFiltersComponent);
export default memo(FiltersBar);
