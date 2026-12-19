import { Fragment, useMemo, useState } from 'react';
import { useTypeNames } from '../../i18n/typeLanguage';
import { TERA_TYPES } from '../../utils/stats';
import { createTextMatcher } from '../../utils/textMatch';
import { EmptyState, FIELD, NUM, SEARCH, Sprite, TEXT_BUTTON, TypeIcons, pct } from './championsUi';

const PAGE_SIZE = 50;
const TIERS = ['S', 'A', 'B', 'C', 'D'];
const TYPES = TERA_TYPES.filter((type) => type !== 'stellar');

// Colunas que só o snapshot do Pikalytics tem; sem ele, saem da tabela em vez de ficarem vazias.
const COLUMNS = [
  { key: 'rank', label: '#', className: 'w-9 text-left sm:w-12' },
  { key: 'name', label: 'Pokémon', className: 'text-left' },
  { key: 'tier', label: 'Tier', className: 'w-11 text-center sm:w-14', pikalytics: true },
  { key: 'usage', label: 'Uso %', className: 'w-16 text-right sm:w-24' },
  { key: 'win', label: 'Win %', className: 'w-16 text-right sm:w-20' },
  { key: 'brought', label: 'Brought %', className: 'hidden w-24 text-right sm:table-cell', pikalytics: true },
  { key: 'lead', label: 'Lead %', className: 'hidden w-20 text-right sm:table-cell', pikalytics: true },
  { key: 'delta', label: 'Δ semana', className: 'w-16 text-right sm:w-24', pikalytics: true },
];
const TIER_ORDER = Object.fromEntries(TIERS.map((tier, index) => [tier, index]));
// Ordem natural de cada coluna no primeiro clique: rank e nome crescentes, números do maior para o menor.
const ASCENDING_FIRST = new Set(['rank', 'name', 'tier']);

function sortValue(row, key) {
  if (key === 'tier') return TIER_ORDER[row.tier] ?? 9;
  if (key === 'delta') return typeof row.delta === 'number' ? row.delta : -Infinity;
  return row[key];
}

function compareRows(key, direction) {
  return (a, b) => {
    const x = sortValue(a, key);
    const y = sortValue(b, key);
    if (x == null && y == null) return a.rank - b.rank;
    if (x == null) return 1;
    if (y == null) return -1;
    const order = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return (direction === 'asc' ? order : -order) || a.rank - b.rank;
  };
}

function TierBadge({ tier }) {
  if (!tier) return null;
  return (
    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-sm font-reading text-xs font-semibold ${
      tier === 'S' ? 'bg-ink text-surface' : 'border border-line text-ink'
    }`}
    >
      {tier}
    </span>
  );
}

export function Delta({ row }) {
  if (row.delta === undefined) return null;
  if (row.delta === null) return <span className="font-reading text-xs text-muted">novo</span>;
  if (row.delta === 0) return <span className={`${NUM} text-muted`}>=</span>;
  const up = row.delta > 0;
  return (
    <span className={`${NUM} ${up ? 'text-good' : 'text-ink-soft'}`}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? 'subiu' : 'caiu'}</span> {Math.abs(row.delta)}
    </span>
  );
}

/** Aba Uso: uma tabela com busca, filtros, ordenação pelo cabeçalho e páginas de 50. */
export default function UsageTab({ board, entryOf, onOpen }) {
  const { typeLabel } = useTypeNames();
  const pikalytics = board.source === 'pikalytics';
  // Δ semana só com um snapshot anterior para comparar; antes disso a coluna ficaria vazia.
  const weekly = pikalytics && board.rows.some((row) => row.delta !== undefined);
  const columns = COLUMNS.filter((column) => (pikalytics || !column.pikalytics) && (weekly || column.key !== 'delta'));
  const [term, setTerm] = useState('');
  const [tier, setTier] = useState('');
  const [type, setType] = useState('');
  const [megasOnly, setMegasOnly] = useState(false);
  const [sort, setSort] = useState({ key: 'rank', direction: 'asc' });
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const matches = createTextMatcher(term);
    return board.rows
      .filter((row) => matches(row.name) || row.megas.some((mega) => matches(mega.name)))
      .filter((row) => !tier || row.tier === tier)
      .filter((row) => !type || entryOf(row.name)?.types?.includes(type))
      .filter((row) => !megasOnly || row.mega)
      .sort(compareRows(sort.key, sort.direction));
  }, [board.rows, term, tier, type, megasOnly, sort, entryOf]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const maxUsage = Math.max(...board.rows.map((row) => row.usage), 1);
  const resetPage = (setter) => (value) => { setter(value); setPage(0); };

  const toggleSort = (key) => {
    setSort((previous) => (previous.key === key
      ? { key, direction: previous.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: ASCENDING_FIRST.has(key) ? 'asc' : 'desc' }));
    setPage(0);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={term}
          onChange={(e) => resetPage(setTerm)(e.target.value)}
          placeholder="Buscar Pokémon"
          aria-label="Buscar Pokémon na tabela de uso"
          className={`${SEARCH} sm:w-56 sm:flex-none`}
        />
        {pikalytics && (
          <select value={tier} onChange={(e) => resetPage(setTier)(e.target.value)} aria-label="Filtrar por tier" className={`${FIELD} cursor-pointer`}>
            <option value="">Todos os tiers</option>
            {TIERS.map((letter) => <option key={letter} value={letter}>Tier {letter}</option>)}
          </select>
        )}
        <select value={type} onChange={(e) => resetPage(setType)(e.target.value)} aria-label="Filtrar por tipo" className={`${FIELD} cursor-pointer`}>
          <option value="">Todos os tipos</option>
          {TYPES.map((value) => <option key={value} value={value}>{typeLabel(value)}</option>)}
        </select>
        <button
          type="button"
          aria-pressed={megasOnly}
          onClick={() => resetPage(setMegasOnly)(!megasOnly)}
          className={`${TEXT_BUTTON} ${megasOnly ? 'border-accent text-accent-text' : ''}`}
        >
          Só Megas
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState>Nenhum Pokémon com esses filtros.</EmptyState>
      ) : (
        <div className={`overflow-hidden rounded-sm border border-line ${pikalytics ? '' : 'max-w-3xl'}`}>
          <table className="w-full table-fixed font-reading text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-soft">
                {columns.map((column) => {
                  const active = sort.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={`px-2 py-2 font-semibold sm:px-3 ${column.className}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className={`max-w-full cursor-pointer truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${active ? 'text-accent-text' : 'hover:text-ink'}`}
                      >
                        {column.label}
                        {active && <span aria-hidden="true"> {sort.direction === 'asc' ? '↑' : '↓'}</span>}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const entry = entryOf(row.name);
                return (
                  <Fragment key={row.name}>
                    <tr onClick={() => onOpen(row.name)} className="cursor-pointer border-b border-line last:border-b-0 hover:bg-ink/[0.03]">
                      <td className={`${NUM} px-2 py-1.5 text-ink-soft sm:px-3`}>{row.rank}</td>
                      <td className="px-2 py-1.5 sm:px-3">
                        <span className="flex min-w-0 items-center gap-2">
                          <Sprite entry={entry} />
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onOpen(row.name); }}
                            className="min-w-0 cursor-pointer truncate text-left text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                          >
                            {row.name}
                          </button>
                          {row.mega && <span className="shrink-0 rounded-sm border border-line px-1 text-xs text-ink-soft">Mega</span>}
                          <span className="hidden sm:inline-flex"><TypeIcons types={entry?.types} /></span>
                        </span>
                      </td>
                      {pikalytics && <td className="px-2 py-1.5 text-center sm:px-3"><TierBadge tier={row.tier} /></td>}
                      <td className="px-2 py-1.5 text-right sm:px-3">
                        <span className={`${NUM} text-ink`}>{pct(row.usage)}</span>
                        <span className="ml-auto mt-1 block h-0.5 w-full max-w-16 bg-line">
                          <span className="ml-auto block h-full bg-ink-soft" style={{ width: `${(row.usage / maxUsage) * 100}%` }} />
                        </span>
                      </td>
                      <td className={`${NUM} px-2 py-1.5 text-right text-ink-soft sm:px-3`}>{pct(row.win)}</td>
                      {pikalytics && (
                        <>
                          <td className={`${NUM} hidden px-3 py-1.5 text-right text-ink-soft sm:table-cell`}>{pct(row.brought)}</td>
                          <td className={`${NUM} hidden px-3 py-1.5 text-right text-ink-soft sm:table-cell`}>{pct(row.lead)}</td>
                          {weekly && <td className="px-2 py-1.5 text-right sm:px-3"><Delta row={row} /></td>}
                        </>
                      )}
                    </tr>
                    {row.megas.map((mega) => (
                      <tr key={mega.name} onClick={() => onOpen(row.name)} className="cursor-pointer border-b border-line text-ink-soft last:border-b-0 hover:bg-ink/[0.03]">
                        <td />
                        <td className="truncate py-1 pl-12 pr-2 text-xs sm:pr-3">{mega.name}</td>
                        {pikalytics && <td />}
                        <td className={`${NUM} px-2 py-1 text-right text-xs sm:px-3`}>{pct(mega.usage)}</td>
                        <td colSpan={columns.length - (pikalytics ? 4 : 3)} />
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-2">
          <span className={`${NUM} text-xs text-muted`}>
            {current * PAGE_SIZE + 1}–{Math.min((current + 1) * PAGE_SIZE, rows.length)} de {rows.length}
          </span>
          <span className="flex gap-2">
            {current > 0 && <button type="button" onClick={() => setPage(current - 1)} className={TEXT_BUTTON}>Anterior</button>}
            {current < pages - 1 && <button type="button" onClick={() => setPage(current + 1)} className={TEXT_BUTTON}>Próxima</button>}
          </span>
        </div>
      )}
    </div>
  );
}
