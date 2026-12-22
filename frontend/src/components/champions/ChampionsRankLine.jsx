import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Delta } from './UsageTab';
import { NUM, formatDate, pct } from './championsUi';
import { championsRosterQuery, championsSnapshotsQuery } from '../../hooks/championsQueries';
import { PIKALYTICS_SOURCE, baseSpecies } from '../../services/championsMeta';
import { queryClient } from '../../services/queryClient';
import { resolveSmogonName } from '../../utils/smogon';

/** Linha do Pokémon no snapshot, com a data e a variação de posição (undefined sem a semana anterior); null fora do tier list. */
function rankOf(variety, snapshots, roster) {
  const name = resolveSmogonName(variety, roster.map((entry) => entry.pokemon));
  const current = name && snapshots.rows.find((entry) => entry.pokemon === baseSpecies(name));
  if (!current) return null;
  const old = snapshots.previous?.rows.find((entry) => entry.pokemon === current.pokemon);
  return {
    ...current,
    date: snapshots.date,
    delta: snapshots.previous ? (old ? old.rank - current.rank : null) : undefined,
  };
}

/**
 * Tier, rank, uso, win, brought, lead e variação semanal do Pokémon no snapshot mais recente do Pikalytics. Some
 * quando o formato não tem snapshot ou o Pokémon não está no tier list.
 */
export default function ChampionsRankLine({ variety, formatId }) {
  const { data: snapshots } = useQuery(championsSnapshotsQuery(formatId), queryClient);
  const { data: roster } = useQuery(championsRosterQuery(formatId), queryClient);
  const row = useMemo(() => (snapshots && roster ? rankOf(variety, snapshots, roster) : null), [variety, snapshots, roster]);

  if (!row) return null;
  const cells = [
    { label: 'Tier', value: row.tier_letter },
    { label: 'Rank', value: `#${row.rank}` },
    { label: 'Uso', value: pct(Number(row.usage_percent)) },
    { label: 'Win', value: pct(row.win_rate == null ? null : Number(row.win_rate)) },
    { label: 'Brought', value: pct(row.brought_percent == null ? null : Number(row.brought_percent)) },
    { label: 'Lead', value: pct(row.lead_percent == null ? null : Number(row.lead_percent)) },
  ];
  // Sem a semana anterior a célula de variação some, e a grade fica com 6 colunas em vez de 7.
  const columns = row.delta === undefined ? 'sm:grid-cols-6' : 'sm:grid-cols-7';
  return (
    <div className="space-y-1">
      <dl className={`grid grid-cols-3 gap-px overflow-hidden rounded-sm border border-line bg-line ${columns}`}>
        {cells.map((cell) => (
          <div key={cell.label} className="bg-surface px-3 py-2">
            <dt className="font-reading text-xs text-ink-soft">{cell.label}</dt>
            <dd className={`${NUM} text-base text-ink`}>{cell.value}</dd>
          </div>
        ))}
        {row.delta !== undefined && (
          <div className="bg-surface px-3 py-2">
            <dt className="font-reading text-xs text-ink-soft">Semana</dt>
            <dd className="text-base"><Delta row={row} /></dd>
          </div>
        )}
      </dl>
      <p className="font-reading text-xs text-muted">
        {PIKALYTICS_SOURCE}, snapshot de {formatDate(row.date)}. Uso: % dos times; win: vitórias quando levado; brought: % das
        partidas em que foi levado; lead: % das partidas em que abriu.
      </p>
    </div>
  );
}
