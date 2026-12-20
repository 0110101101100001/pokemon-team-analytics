import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LoadError from '../components/LoadError';
import { ActiveFilters } from '../components/FiltersBar';
import GenerationNav, { jumpBarHeight, listenForInterrupt, scrollToElement } from '../components/GenerationNav';
import TrainerCard, { TrainerCardSkeleton } from '../components/trainers/TrainerCard';
import GenerationPlate from '../components/GenerationPlate';
import TrainerModal from '../components/trainers/TrainerModal';
import { HeaderSearch, HeaderSelect, OPTION_CLASS } from '../components/layout/HeaderControls';
import HeaderToolbar from '../components/layout/HeaderToolbar';
import MobileFilters from '../components/layout/MobileFilters';
import SectionHeading, { ResultCount } from '../components/layout/SectionHeading';
import { TYPE_NAMES } from '../services/api';
import { fetchTrainers, subscribeTrainers } from '../services/trainers';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { getHeaderHeight } from '../components/layout/headerHeight';
import { useHashOverlay, useHashRoute } from '../hooks/useHashPath';
import { formatHash, navigateHash } from '../navigation/hashRoute';
import { trainerHref } from '../navigation/sections';
import { usePreferences } from '../preferences/usePreferences';
import EmptyState from '../components/EmptyState';
import {
  FILTER_GROUPS, MIXED_TYPE, REGIONS, createNameMatcher, gamesOf, matchingBattles, regionGeneration, regionsOf, roleLabel, rolesOf, sortByMatchedBattle,
} from '../utils/trainers';
import { useTypeNames } from '../i18n/typeLanguage';

const SEARCH_DEBOUNCE_MS = 200;
const NO_STATUS = {};
const EMPTY_FILTERS = Object.fromEntries(FILTER_GROUPS.map((group) => [group, []]));

const option = (value, label, type) => ({ value, label, type });
// Filtros de um valor só: escolher outro troca o atual em vez de somar (o jogo).
const SINGLE_GROUPS = new Set(['game']);

// Jogos e papéis vêm dos próprios treinadores; região e tipo têm opções fixas.
const filterSelects = (games, roles, typeLabel) => [
  { group: 'region', placeholder: 'Região', options: REGIONS.map((region) => option(region, region)) },
  { group: 'game', placeholder: 'Jogo', options: games.map((game) => option(game, game)) },
  {
    group: 'type',
    placeholder: 'Tipo',
    options: [...TYPE_NAMES.map((type) => option(type, typeLabel(type), type)), option(MIXED_TYPE, 'Vários tipos')],
  },
  { group: 'role', placeholder: 'Papel', options: roles.map((role) => option(role, roleLabel(role))) },
];

const HEADING_TITLE = 'Liga';
// Folga entre a barra de gerações e o começo da região, no salto e na conta da região "atual".
const JUMP_GAP = 12;
// Duração da transição do header ao recolher (AppHeader), mais uma folga.
const HEADER_SETTLE_MS = 260;

/**
 * Acerta a região sob o header no fim de um salto: no caminho o header recolhe e os cards de cima terminam de
 * carregar, e a rolagem suave para fora do lugar. Acerta na hora e de novo depois do header; então chama `onFinish`.
 */
function settleRegion(element, onFinish) {
  const align = () => element?.scrollIntoView({ behavior: 'instant', block: 'start' });
  align();
  setTimeout(() => {
    align();
    requestAnimationFrame(onFinish);
  }, HEADER_SETTLE_MS);
}

/**
 * Posição, em `keys`, da última região cujo começo já passou sob o header e a barra de gerações. São poucas seções
 * (uma por região): medir na rolagem, uma vez por quadro, sai barato.
 * Devolve [posição, travar]: `travar(posição)` prende o destaque nela durante um salto pela barra (a rolagem passa
 * pelas regiões do meio) e devolve a função que destrava e volta a seguir a rolagem.
 */
function useCurrentRegion(keys, refs) {
  const [current, setCurrent] = useState(0);
  const lockedRef = useRef(null);
  const updateRef = useRef(() => {});
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (lockedRef.current != null) return;
      const line = getHeaderHeight() + jumpBarHeight() + JUMP_GAP + 2;
      let position = 0;
      keys.forEach((key, index) => {
        const node = refs.current.get(key);
        if (node && node.getBoundingClientRect().top <= line) position = index;
      });
      setCurrent(position);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    updateRef.current = update;
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [keys, refs]);
  const lock = useCallback((position) => {
    lockedRef.current = position;
    setCurrent(position);
    return () => {
      if (lockedRef.current == null) return;
      lockedRef.current = null;
      updateRef.current();
    };
  }, []);
  return [Math.min(current, Math.max(0, keys.length - 1)), lock];
}

function useTrainers() {
  const [state, setState] = useState({ status: 'loading', trainers: [] });
  const load = useCallback(() => {
    setState({ status: 'loading', trainers: [] });
    fetchTrainers()
      .then((trainers) => setState({ status: 'ready', trainers }))
      .catch(() => setState({ status: 'error', trainers: [] }));
  }, []);
  useEffect(load, [load]);
  // A lista guardada aparece primeiro; se o banco mandar outra, ela substitui a da tela.
  useEffect(() => subscribeTrainers((trainers) => setState({ status: 'ready', trainers })), []);
  return { ...state, retry: load };
}

export default function TrainersSection({ entryByName, onSelectPokemon }) {
  const { status, trainers, retry } = useTrainers();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, query ? SEARCH_DEBOUNCE_MS : 0);
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const games = useMemo(() => gamesOf(trainers), [trainers]);
  const { typeLabel } = useTypeNames();
  const selects = useMemo(() => filterSelects(games, rolesOf(trainers), typeLabel), [games, trainers, typeLabel]);

  // O jogo padrão da conta (Configurações → Preferências) entra como filtro uma vez, quando a lista chega.
  const { values: preferences } = usePreferences();
  const preferredGameApplied = useRef(false);
  useEffect(() => {
    const game = preferences.default_league_game;
    if (preferredGameApplied.current || !game || !games.includes(game)) return;
    preferredGameApplied.current = true;
    setFilters((current) => ({ ...current, game: [game] }));
  }, [games, preferences.default_league_game]);
  const labels = useMemo(() => Object.fromEntries(selects.map(({ group, options }) => [
    group,
    new Map(options.map(({ value, label }) => [value, label])),
  ])), [selects]);

  const visible = useMemo(() => {
    const matchesName = createNameMatcher(debouncedQuery);
    const matched = trainers
      .filter(matchesName)
      .map((trainer) => ({ trainer, battles: matchingBattles(trainer, filters) }))
      .filter(({ battles }) => battles.length > 0);
    // Sem filtro vale a ordem de estreia (groupTrainers); com filtro, a ordem das batalhas que passaram nele.
    const filtered = FILTER_GROUPS.some((group) => filters[group].length > 0);
    return filtered ? sortByMatchedBattle(matched) : matched;
  }, [trainers, debouncedQuery, filters]);

  // Cada treinador entra na região da primeira batalha que passou nos filtros.
  const byRegion = useMemo(() => regionsOf(visible.map(({ battles }) => battles[0]))
    .map((region) => ({ region, entries: visible.filter(({ battles }) => battles[0].region === region) })), [visible]);
  // A lista é por região, na ordem das gerações (Kanto é a 1ª; Galar e Hisui, a 8ª; Paldea e Kitakami, a 9ª). Na barra
  // de gerações, cada geração rola até a primeira região dela. Região fora da tabela usa a geração da batalha.
  const regionGenerations = useMemo(
    () => byRegion.map(({ region, entries }) => regionGeneration(region) ?? entries[0].battles[0].generation),
    [byRegion],
  );
  const availableGenerations = useMemo(() => new Set(regionGenerations), [regionGenerations]);
  const regionKeys = useMemo(() => byRegion.map(({ region }) => region), [byRegion]);
  const regionRefs = useRef(new Map());
  const [currentRegion, lockRegion] = useCurrentRegion(regionKeys, regionRefs);
  // Como na Pokédex: a barra mostra a região tocada na hora e fica nela até a rolagem terminar; um gesto do usuário
  // no meio do caminho devolve a barra à rolagem.
  const jumpToGeneration = useCallback((generation) => {
    const position = regionGenerations.indexOf(generation);
    let stopListening = () => {};
    let released = false;
    const release = lockRegion(position);
    const unlock = () => {
      released = true;
      stopListening();
      release();
    };
    stopListening = listenForInterrupt(unlock);
    const element = regionRefs.current.get(regionKeys[position]);
    // Um gesto no meio do caminho já destravou: o acerto final não puxa a tela de volta.
    scrollToElement(element, () => { if (!released) settleRegion(element, unlock); });
  }, [regionKeys, regionGenerations, lockRegion]);
  // Como na Pokédex: com busca ou filtro, a lista sai da ordem natural e a barra some.
  const showGenerations = !debouncedQuery.trim() && FILTER_GROUPS.every((group) => filters[group].length === 0)
    && byRegion.length > 1;

  // Anterior e Próximo da ficha percorrem a lista como está na tela (regiões em ordem, com busca e filtros).
  const ordered = useMemo(() => byRegion.flatMap(({ entries }) => entries.map(({ trainer }) => trainer)), [byRegion]);

  const activeFilters = useMemo(() => FILTER_GROUPS.flatMap((group) =>
    filters[group].map((value) => ({ type: group, value, label: labels[group].get(value) ?? value }))), [filters, labels]);

  const addFilter = useCallback((group) => (e) => {
    const { value } = e.target;
    e.target.value = '';
    if (!value) return;
    setFilters((current) => {
      if (SINGLE_GROUPS.has(group)) return { ...current, [group]: [value] };
      return current[group].includes(value) ? current : { ...current, [group]: [...current[group], value] };
    });
  }, []);

  const removeFilter = useCallback((key) => {
    const separator = key.indexOf(':');
    const [group, value] = [key.slice(0, separator), key.slice(separator + 1)];
    setFilters((current) => ({ ...current, [group]: current[group].filter((item) => item !== value) }));
  }, []);

  // O treinador aberto mora no endereço (`#/treinadores/giovanni`), então o link abre a ficha dele.
  // Ela começa na primeira batalha que passou nos filtros; por link, na primeira do treinador.
  const route = useHashRoute();
  const openedSlug = route.segments[1] ?? null;
  const opened = useMemo(() => {
    const trainer = openedSlug && trainers.find((candidate) => candidate.slug === openedSlug);
    if (!trainer) return null;
    const entry = visible.find((candidate) => candidate.trainer === trainer);
    return { trainer, battleId: (entry ?? trainer).battles[0].id };
  }, [openedSlug, trainers, visible]);
  const trainerOverlay = useHashOverlay(Boolean(opened));
  const openTrainer = useCallback((slug) => trainerOverlay.open(trainerHref(slug)), [trainerOverlay]);
  // Trocar de treinador com a ficha aberta não empilha histórico: voltar fecha a ficha.
  const navigateTrainer = useCallback((slug) => navigateHash(trainerHref(slug), { replace: true }), []);
  const neighbors = useMemo(() => {
    const index = opened ? ordered.indexOf(opened.trainer) : -1;
    if (index === -1 || ordered.length < 2) return { previous: null, next: null };
    const pick = (trainer) => (trainer ? { slug: trainer.slug, name: trainer.name } : null);
    return { previous: pick(ordered[index - 1]), next: pick(ordered[index + 1]) };
  }, [opened, ordered]);
  const closeTrainer = useCallback(
    () => trainerOverlay.close(formatHash(route.segments.slice(0, 1))),
    [trainerOverlay, route],
  );

  const count = visible.length;

  // Os mesmos selects na barra (sm+) e no sheet de filtros do celular.
  const filterControls = (
    <>
            {selects.map(({ group, placeholder, options }) => {
              // O jogo mostra o escolhido no próprio campo e troca ao escolher outro; "Todos os jogos" limpa.
              if (SINGLE_GROUPS.has(group)) {
                return (
                  <HeaderSelect
                    key={group}
                    label={`Filtrar por ${placeholder.toLowerCase()}`}
                    value={filters[group][0] ?? ''}
                    onChange={(e) => setFilters((current) => ({ ...current, [group]: e.target.value ? [e.target.value] : [] }))}
                    className="lg:w-36 lg:shrink-0"
                  >
                    <option value="" className={OPTION_CLASS}>Todos os jogos</option>
                    {options.map(({ value, label, type }) => (
                      <option key={value} value={value} data-type={type} className={OPTION_CLASS}>{label}</option>
                    ))}
                  </HeaderSelect>
                );
              }
              return (
                <HeaderSelect
                  key={group}
                  label={`Filtrar por ${placeholder.toLowerCase()}`}
                  placeholder={placeholder}
                  onChange={addFilter(group)}
                  className="lg:w-36 lg:shrink-0"
                >
                  {options.map(({ value, label, type }) => (
                    <option key={value} value={value} data-type={type} disabled={filters[group].includes(value)} className={OPTION_CLASS}>{label}</option>
                  ))}
                </HeaderSelect>
              );
            })}
    </>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <HeaderToolbar>
        <div className="flex w-full flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-2">
          <div className="flex gap-1.5 lg:contents">
            <HeaderSearch
              label="Pesquisar treinador pelo nome"
              placeholder="Nome do treinador..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <MobileFilters count={activeFilters.length} onClear={() => setFilters(EMPTY_FILTERS)}>{filterControls}</MobileFilters>
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-sm:hidden sm:grid-cols-4 sm:gap-2 lg:contents">{filterControls}</div>
        </div>
      </HeaderToolbar>

      <SectionHeading
        title={HEADING_TITLE}
        subtitle={status === 'ready' ? (
          <>
            Líderes, Elite 4 e campeões · <ResultCount count={count} singular="treinador" plural="treinadores" query={debouncedQuery} />
          </>
        ) : 'Líderes, Elite 4 e campeões de cada região'}
      />

      {activeFilters.length > 0 && (
        <div className="space-y-1.5">
          <ActiveFilters
            activeFilters={activeFilters}
            filterStatus={NO_STATUS}
            onRemoveFilter={removeFilter}
            onClear={() => setFilters(EMPTY_FILTERS)}
            clearOnPhone
          />
          <p className="font-reading text-sm text-brown">
            Opções do mesmo filtro se somam (ou); filtros diferentes valem juntos na mesma batalha.
          </p>
        </div>
      )}

      {/* Esqueleto no formato da primeira região: a grade de verdade entra no mesmo lugar, sem empurrar nada. */}
      {status === 'loading' && (
        <div role="status" aria-label="Carregando os treinadores...">
          <div aria-hidden="true" className="mb-4 border-b border-ink/15 pb-2">
            <span className="block h-6 w-56 animate-pulse rounded-sm bg-line/70 motion-reduce:animate-none sm:h-7" />
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }, (_, index) => <TrainerCardSkeleton key={index} />)}
          </ul>
        </div>
      )}

      {status === 'error' && (
        <LoadError onRetry={retry} />
      )}

      {status === 'ready' && count === 0 && (
        <EmptyState copy="league" action={{ onClick: () => setFilters(EMPTY_FILTERS) }} />
      )}

      {showGenerations && (
        <GenerationNav
          available={availableGenerations}
          current={regionGenerations[currentRegion]}
          currentName={regionKeys[currentRegion]}
          onSelect={jumpToGeneration}
        />
      )}

      {byRegion.map(({ region, entries }) => (
        <section
          key={region}
          aria-label={region}
          ref={(node) => { if (node) regionRefs.current.set(region, node); else regionRefs.current.delete(region); }}
          // O header já vem do scroll-padding-top do html: aqui só a barra de gerações e a folga.
          style={{ scrollMarginTop: `${jumpBarHeight() + JUMP_GAP}px` }}
        >
          <GenerationPlate
            as="div"
            className="mb-4"
            generation={regionGeneration(region) ?? entries[0].battles[0].generation}
            region={region}
            count={entries.length}
            unit={entries.length === 1 ? 'treinador' : 'treinadores'}
            blurb={false}
          />
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {entries.map(({ trainer }) => (
              <TrainerCard key={trainer.slug} trainer={trainer} region={region} entryByName={entryByName} onOpen={openTrainer} />
            ))}
          </ul>
        </section>
      ))}

      {opened && (
        <TrainerModal
          trainer={opened.trainer}
          initialBattleId={opened.battleId}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
          onClose={closeTrainer}
          previous={neighbors.previous}
          next={neighbors.next}
          onNavigate={navigateTrainer}
        />
      )}
    </div>
  );
}
