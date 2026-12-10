import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import MoveAbilityModal from '../components/MoveAbilityModal';
import MoveTable from '../components/moves/MoveTable';
import SpecialMoves, { specialMovesOf } from '../components/moves/SpecialMoves';
import ContestTable from '../components/moves/ContestTable';
import { CONTEST_CATEGORIES, CONTEST_MOVES, filterContestMoves } from '../utils/contests';
import { BrushUnderline } from '../components/InkDecor';
import { DAMAGE_CLASS_LABELS } from '../components/moves/moveTableStyles';
import { HeaderSearch, HeaderSegmented, HeaderSelect, OPTION_CLASS } from '../components/layout/HeaderControls';
import HeaderToolbar, { ToolbarRow } from '../components/layout/HeaderToolbar';
import MobileFilters from '../components/layout/MobileFilters';
import SectionHeading, { ResultCount } from '../components/layout/SectionHeading';
import MOVE_LIST from '../data/moves.json';
import { TYPE_NAMES, movePowerOf } from '../services/api';
import { moveAccuracyOf } from '../utils/movePower';
import { createTextMatcher } from '../utils/textMatch';
import { GENERATIONS, MOVE_FLAGS, POWER_RANGES, TARGET_GROUPS, matchesMoveFilters } from '../utils/moveFilters';
import { useTypeNames } from '../i18n/typeLanguage';
import { formatSlug } from '../utils/filters';
import { useConsumeHashParam } from '../hooks/useHashParam';
import { SEARCH_PARAM } from '../navigation/sections';

// Categoria do golpe em botões com os ícones dos jogos; o nome vai no aria-label e no tooltip.
const CATEGORY_OPTIONS = [
  { value: '', label: 'Todas', name: 'Todas as categorias' },
  ...Object.entries(DAMAGE_CLASS_LABELS).map(([value, name]) => ({
    value,
    name,
    label: <img src={`/sprites/categorias/${value}.png`} alt="" width={32} height={14} className="h-[14px] w-8 [image-rendering:pixelated]" />,
  })),
];

// moves.json (scripts/build-moves.mjs): [slug, tipo, categoria, poder, precisão, PP, geração, prioridade, alvo, marcas].
const MOVES = MOVE_LIST.map(([slug, type, damageClass, power, accuracy, pp, generation, priority, target, flags]) => ({
  slug, type, damageClass, power: movePowerOf({ name: slug, power }), accuracy: moveAccuracyOf(accuracy), pp, generation, priority, target, flags,
}));

// Totais de cada aba, para o "N de total" do subtítulo.
const specialTotal = (kind) => {
  const { first, second } = specialMovesOf(kind, { term: '', type: '' });
  return first.length + second.length;
};
const TOTALS = { learnable: MOVES.length, contest: CONTEST_MOVES.length, max: specialTotal('max'), z: specialTotal('z') };

const FLAG_BUTTON =
  'h-9 cursor-pointer whitespace-nowrap rounded-sm border-[1.5px] px-2.5 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2';
// `page`: na página, acima da tabela; `header`: no sheet de filtros do celular, que usa as cores do header.
const FLAG_TONES = {
  page: {
    base: 'focus-visible:ring-paint-cobalt',
    on: 'border-ink bg-ink font-semibold text-page',
    off: 'border-ink/40 bg-transparent text-ink hover:border-ink',
  },
  header: {
    base: 'focus-visible:ring-paint-pistachio/70',
    on: 'border-header-ink bg-header-ink font-semibold text-header',
    off: 'border-[color:var(--control-border)] text-header-ink hover:border-header-ink',
  },
};

/** Marcas do golpe (contato, som, prioridade...): botões que se somam; o ligado fica preenchido. */
function FlagToggles({ value, onToggle, tone = 'page', className = '' }) {
  const colors = FLAG_TONES[tone];
  return (
    <div role="group" aria-label="Marcas do golpe" className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {MOVE_FLAGS.map((flag) => {
        const selected = value.includes(flag.value);
        return (
          <button
            key={flag.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggle(flag.value)}
            className={`${FLAG_BUTTON} ${colors.base} ${selected ? colors.on : colors.off}`}
          >
            {flag.label}
          </button>
        );
      })}
    </div>
  );
}

// Golpes comuns (os que algum Pokémon aprende) e os especiais, que entram só por Dynamax ou cristal Z.
const KINDS = [
  { value: 'learnable', label: 'Golpes' },
  { value: 'max', label: 'Dynamax / G-Max' },
  { value: 'z', label: 'Golpes Z' },
  { value: 'contest', label: 'Concursos' },
];

function KindTabs({ value, onChange }) {
  return (
    <div role="tablist" aria-label="Tipo de golpe" className="inline-flex flex-wrap gap-1 border-b-[1.5px] border-ink/70">
      {KINDS.map((kind) => {
        const selected = kind.value === value;
        return (
          <button
            key={kind.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(kind.value)}
            className={`relative h-9 cursor-pointer rounded-sm px-3 font-reading text-[15px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
              selected ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {kind.label}
            <BrushUnderline color="var(--accent)" active={selected} className="inset-x-2 -bottom-1 h-[5px] w-[calc(100%-1rem)]" />
          </button>
        );
      })}
    </div>
  );
}

export default function MovesSection({ entryByName, onSelectPokemon }) {
  const { typeLabel } = useTypeNames();
  const [query, setQuery] = useState('');
  const [moveType, setMoveType] = useState('');
  const [damageClass, setDamageClass] = useState('');
  const [powerRange, setPowerRange] = useState('');
  const [generation, setGeneration] = useState('');
  const [target, setTarget] = useState('');
  const [flags, setFlags] = useState([]);
  const [openMove, setOpenMove] = useState(null);
  const [detail, setDetail] = useState(null);
  const [kind, setKind] = useState('learnable');
  const special = kind === 'max' || kind === 'z';
  const contest = kind === 'contest';
  const [contestCategory, setContestCategory] = useState('');

  const deferredQuery = useDeferredValue(query);

  const moves = useMemo(() => {
    const matches = createTextMatcher(deferredQuery);
    const extra = { power: powerRange, generation, target, flags };
    return MOVES.filter((move) =>
      (!moveType || move.type === moveType) &&
      (!damageClass || move.damageClass === damageClass) &&
      matchesMoveFilters(move, extra) &&
      matches(move.slug));
  }, [moveType, damageClass, powerRange, generation, target, flags, deferredQuery]);

  const specialFilters = useMemo(() => ({ term: deferredQuery, type: moveType }), [deferredQuery, moveType]);
  const contestMoves = useMemo(
    () => (contest ? filterContestMoves(CONTEST_MOVES, { ...specialFilters, category: contestCategory }) : []),
    [contest, specialFilters, contestCategory],
  );
  const specialCount = useMemo(() => {
    if (!special) return 0;
    const { first, second } = specialMovesOf(kind, specialFilters);
    return first.length + second.length;
  }, [special, kind, specialFilters]);

  const handleQuery = useCallback((e) => setQuery(e.target.value), []);
  // Vindo da busca do site: o golpe filtrado e já aberto.
  useConsumeHashParam(SEARCH_PARAM, (slug) => {
    setQuery(formatSlug(slug));
    setOpenMove(slug);
  });
  const toggleFlag = useCallback(
    (flag) => setFlags((current) => (current.includes(flag) ? current.filter((f) => f !== flag) : [...current, flag])),
    [],
  );
  const toggleMove = useCallback((slug) => setOpenMove((current) => (current === slug ? null : slug)), []);
  const closeDetail = useCallback(() => setDetail(null), []);

  const count = contest ? contestMoves.length : special ? specialCount : moves.length;

  // Os mesmos selects na barra (sm+) e no sheet de filtros do celular.
  const categoryFilter = contest ? contestCategory : damageClass;
  // Poder, geração, alvo e marcas só existem nos golpes comuns; nas outras abas ficam guardados, sem valer.
  const learnable = kind === 'learnable';
  const extraCount = learnable ? [powerRange, generation, target].filter(Boolean).length + flags.length : 0;
  const filterCount = (moveType ? 1 : 0) + (categoryFilter ? 1 : 0) + extraCount;
  const clearFilters = () => {
    setMoveType('');
    setContestCategory('');
    setDamageClass('');
    setPowerRange('');
    setGeneration('');
    setTarget('');
    setFlags([]);
  };
  const filterControls = (
    <>
            <HeaderSelect label="Filtrar por tipo do golpe" value={moveType} onChange={(e) => setMoveType(e.target.value)} className="lg:w-44 lg:shrink-0">
              <option value="" className={OPTION_CLASS}>Todos os tipos</option>
              {TYPE_NAMES.map((type) => <option key={type} value={type} data-type={type} className={OPTION_CLASS}>{typeLabel(type)}</option>)}
            </HeaderSelect>
            {/* Golpes Z e Max tomam a categoria do golpe base: o filtro só vale para os comuns. Nos Concursos, vira a categoria do Concurso. */}
            {contest ? (
              <HeaderSelect label="Filtrar pela categoria do Concurso" value={contestCategory} onChange={(e) => setContestCategory(e.target.value)} className="lg:w-44 lg:shrink-0">
                <option value="" className={OPTION_CLASS}>Todas as categorias</option>
                {Object.entries(CONTEST_CATEGORIES).map(([value, { label, game }]) => (
                  <option key={value} value={value} className={OPTION_CLASS}>{label} ({game})</option>
                ))}
              </HeaderSelect>
            ) : (
              <HeaderSegmented
                label="Filtrar por categoria do golpe"
                options={CATEGORY_OPTIONS}
                value={damageClass}
                onChange={setDamageClass}
                disabled={special}
                className="lg:shrink-0"
              />
            )}
            {learnable && (
              <>
                <HeaderSelect label="Filtrar por faixa de poder" value={powerRange} onChange={(e) => setPowerRange(e.target.value)} className="lg:w-36 lg:shrink-0">
                  <option value="" className={OPTION_CLASS}>Qualquer poder</option>
                  {POWER_RANGES.map((range) => <option key={range.value} value={range.value} className={OPTION_CLASS}>{range.label}</option>)}
                </HeaderSelect>
                <HeaderSelect label="Filtrar por geração" value={generation} onChange={(e) => setGeneration(e.target.value)} className="lg:w-36 lg:shrink-0">
                  <option value="" className={OPTION_CLASS}>Todas as gerações</option>
                  {GENERATIONS.map((gen) => <option key={gen} value={gen} className={OPTION_CLASS}>Geração {gen}</option>)}
                </HeaderSelect>
                <HeaderSelect label="Filtrar por alvo" value={target} onChange={(e) => setTarget(e.target.value)} className="lg:w-40 lg:shrink-0">
                  <option value="" className={OPTION_CLASS}>Qualquer alvo</option>
                  {TARGET_GROUPS.map((group) => <option key={group.value} value={group.value} className={OPTION_CLASS}>{group.label}</option>)}
                </HeaderSelect>
              </>
            )}
    </>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <HeaderToolbar>
        <ToolbarRow rowFrom="lg">
          <div className="flex gap-1.5 lg:contents">
            <HeaderSearch label="Pesquisar golpe por nome" placeholder="Nome do golpe..." value={query} onChange={handleQuery} className="min-w-[200px] lg:flex-1" />
            <MobileFilters count={filterCount} onClear={clearFilters}>
              {filterControls}
              {learnable && <FlagToggles value={flags} onToggle={toggleFlag} tone="header" />}
            </MobileFilters>
          </div>
          <div className={`grid grid-cols-2 gap-1.5 max-sm:hidden sm:gap-2 lg:contents ${learnable ? 'sm:grid-cols-3' : ''}`}>{filterControls}</div>
        </ToolbarRow>
      </HeaderToolbar>

      <SectionHeading
        title="Golpes"
        subtitle={<ResultCount count={count} total={TOTALS[kind]} singular="golpe" plural="golpes" query={deferredQuery} />}
      />

      <KindTabs value={kind} onChange={setKind} />
      {learnable && <FlagToggles value={flags} onToggle={toggleFlag} className="max-sm:hidden" />}

      {contest && <ContestTable moves={contestMoves} openMove={openMove} onToggleMove={toggleMove} onSelectMove={setDetail} onClearFilters={clearFilters} />}
      {special && (
        <SpecialMoves kind={kind} filters={specialFilters} entryByName={entryByName} onSelectPokemon={onSelectPokemon} onClearFilters={clearFilters} />
      )}
      {learnable && (
        <MoveTable
          moves={moves}
          openMove={openMove}
          onToggleMove={toggleMove}
          onSelectMove={setDetail}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
          onClearFilters={clearFilters}
        />
      )}

      {detail && <MoveAbilityModal kind="move" name={detail} onClose={closeDetail} />}
    </div>
  );
}
