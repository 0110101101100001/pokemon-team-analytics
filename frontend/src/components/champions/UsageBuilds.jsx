import { Fragment, useEffect, useMemo, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { EmptyState, Moves, NUM, Sprite, TEXT_BUTTON, pct, useMoveTypes, usePointsOrigin } from './championsUi';
import { ACTION, CopyPasteButton } from './TeamActions';
import { TierBadge } from './TierBadge';
import { useAppActions } from '../builds/appActions';
import { itemSpriteUrl } from '../../services/api';
import { deltaTone, sortBuilds } from '../../utils/championsBuilds';
import { formatPoints, showdownBuildText } from '../../utils/championsStats';
import { championsTeamMembers } from '../../utils/championsTeam';

const PAGE_SIZE = 50;
const DELTA_CLASS = { good: 'text-good', bad: 'text-danger', flat: 'text-muted' };
const SORTABLE = [
  { key: 'teams', label: 'Times', className: 'w-[4.5rem] sm:w-28' },
  { key: 'win_rate', label: 'Win rate', className: 'w-20 sm:w-28' },
  { key: 'coverage', label: 'Cobertura', className: 'hidden w-52 sm:table-cell' },
];

const SM = '(min-width: 640px)';
const LG = '(min-width: 1024px)';

/** Colunas visíveis na largura atual (Cobertura a partir de 640px, Golpes a partir de 1024px), para o colSpan da linha
 * aberta: um colSpan maior que as colunas visíveis cria colunas fantasmas e espreme a coluna do Pokémon. */
function useColumnCount() {
  const count = () => 4 + Number(window.matchMedia(SM).matches) + Number(window.matchMedia(LG).matches);
  const [columns, setColumns] = useState(count);
  useEffect(() => {
    const lists = [window.matchMedia(SM), window.matchMedia(LG)];
    const update = () => setColumns(count());
    lists.forEach((list) => list.addEventListener('change', update));
    return () => lists.forEach((list) => list.removeEventListener('change', update));
  }, []);
  return columns;
}

function Coverage({ build }) {
  const hit = build.super_effective.length;
  const resist = build.resisted.length;
  return (
    <div>
      <p className={`${NUM} text-xs text-ink`}>
        {hit} de {build.targets} super efetivo <span className="text-ink-soft">· {resist} resistem</span>
      </p>
      <span className="relative mt-1 block h-[3px] bg-line">
        <span className="absolute inset-y-0 left-0 bg-good" style={{ width: `${(hit / build.targets) * 100}%` }} />
        <span className="absolute inset-y-0 right-0 bg-danger" style={{ width: `${(resist / build.targets) * 100}%` }} />
      </span>
    </div>
  );
}

function WinRate({ build }) {
  const tone = deltaTone(build.win_delta);
  const sign = build.win_delta > 0 ? '+' : build.win_delta < 0 ? '−' : '±';
  return (
    <>
      <span className={`${NUM} block text-ink`}>{pct(build.win_rate)}</span>
      {build.win_delta != null && (
        <span className={`${NUM} block text-xs ${DELTA_CLASS[tone]}`}>
          {sign}{Math.abs(build.win_delta).toFixed(1).replace('.', ',')} pp
        </span>
      )}
    </>
  );
}

function SpriteList({ names, entryOf }) {
  if (!names.length) return <span className="text-muted">Nenhum</span>;
  return (
    <span className="flex flex-wrap">
      {names.map((name) => <Sprite key={name} entry={entryOf(name)} title={name} size="h-7 w-7" />)}
    </span>
  );
}

function BuildActions({ build, entryOf, formatId, onOpenTeam }) {
  const { notify } = useAppActions();
  const open = async () => {
    try {
      const members = await championsTeamMembers({ pokemon: [build] }, entryOf, formatId);
      if (!members.length) throw new Error('fora da grade');
      onOpenTeam(members, formatId, { append: true });
    } catch {
      notify('Não foi possível montar a build agora.', { tone: 'error' });
    }
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      <CopyPasteButton getText={() => showdownBuildText(build.species, build)} />
      <button type="button" onClick={open} className={ACTION}>Abrir no Team Builder</button>
    </div>
  );
}

function Details({ build, entryOf, typeOf, pointsOrigin, formatId, onOpenTeam }) {
  const origin = pointsOrigin(build);
  return (
    <div className="grid gap-x-8 gap-y-4 px-3 pb-4 pt-1 font-reading text-xs text-ink-soft sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
      <div className="space-y-1 lg:hidden">
        <p className="font-semibold text-ink">Golpes</p>
        <Moves moves={build.moves} typeOf={typeOf} />
      </div>
      <div className="space-y-1 sm:hidden">
        <p className="font-semibold text-ink">Cobertura</p>
        <Coverage build={build} />
        <p>Em {pct(build.share_of_species, 0)} dos times com {build.form}.</p>
      </div>
      <div className="space-y-1">
        <p className="font-semibold text-ink">Natureza e pontos</p>
        <p>{build.nature ? `${build.nature} (${pct(build.nature_share, 0)} da build)` : 'Sem natureza na lista'}</p>
        <p className="text-ink">{build.points ? formatPoints(build.points) : 'Sem spread do Smogon com essa natureza'}</p>
        {origin && <p>Pontos de {origin}.</p>}
      </div>
      <div className="space-y-1">
        <p className="font-semibold text-ink">Parceiros mais comuns</p>
        <ul className="space-y-0.5">
          {build.partners.map((partner) => (
            <li key={partner.pokemon} className="flex items-center gap-1.5">
              <Sprite entry={entryOf(partner.pokemon)} size="h-6 w-6" />
              <span className="min-w-0 truncate text-ink">{partner.pokemon}</span>
              <span className={`${NUM} ml-auto`}>{pct((partner.teams / build.teams) * 100, 0)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2">
        <div className="space-y-1">
          <p className="font-semibold text-ink">Acerta super efetivo</p>
          <SpriteList names={build.super_effective} entryOf={entryOf} />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-ink">Resistem a todos os golpes</p>
          <SpriteList names={build.resisted} entryOf={entryOf} />
        </div>
      </div>
      <div className="sm:col-span-2 lg:col-span-3">
        <BuildActions build={build} entryOf={entryOf} formatId={formatId} onOpenTeam={onOpenTeam} />
      </div>
    </div>
  );
}

/** Visão Por build: uma linha por (forma, item, habilidade, 4 golpes), com 30+ times nos últimos 28 dias. */
export default function UsageBuilds({ builds, entryOf, formatId, onOpenTeam }) {
  const typeOf = useMoveTypes();
  const pointsOrigin = usePointsOrigin(formatId);
  const columns = useColumnCount();
  const [sort, setSort] = useState('teams');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(null);
  const rows = useMemo(() => sortBuilds(builds, sort), [builds, sort]);
  useEffect(() => { setPage(0); }, [builds]);

  if (!rows.length) return <EmptyState>Nenhuma build com esses filtros.</EmptyState>;
  const pages = Math.ceil(rows.length / PAGE_SIZE);
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const keyOf = (build) => [build.form, build.item, build.ability, ...build.moves].join('|');

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-sm border border-line">
        <table className="w-full table-fixed font-reading text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-soft">
              <th scope="col" className="w-9 px-2 py-2 font-semibold sm:w-12 sm:px-3">#</th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">Pokémon e build</th>
              <th scope="col" className="hidden w-72 px-3 py-2 font-semibold lg:table-cell">Golpes</th>
              {SORTABLE.map((column) => {
                const active = sort === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? 'descending' : 'none'}
                    className={`px-2 py-2 font-semibold sm:px-3 ${column.className}`}
                  >
                    <button
                      type="button"
                      onClick={() => { setSort(column.key); setPage(0); }}
                      className={`inline-flex cursor-pointer items-center gap-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${active ? 'text-accent-text' : 'hover:text-ink'}`}
                    >
                      {column.label}
                      {active && <ArrowDown className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((build, index) => {
              const key = keyOf(build);
              const expanded = open === key;
              const entry = entryOf(build.form) ?? entryOf(build.species);
              const toggle = () => setOpen(expanded ? null : key);
              return (
                <Fragment key={key}>
                  <tr
                    onClick={toggle}
                    className={`cursor-pointer align-top transition-colors hover:bg-ink/[0.03] ${expanded ? 'bg-ink/[0.03]' : 'border-b border-line last:border-b-0'}`}
                  >
                    <td className={`${NUM} px-2 py-2 text-ink-soft sm:px-3`}>{current * PAGE_SIZE + index + 1}</td>
                    <td className="px-2 py-2 sm:px-3">
                      <span className="flex min-w-0 items-start gap-2">
                        <Sprite entry={entry} />
                        <span className="min-w-0">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <button
                              type="button"
                              aria-expanded={expanded}
                              onClick={(e) => { e.stopPropagation(); toggle(); }}
                              className="min-w-0 cursor-pointer truncate text-left text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                            >
                              {build.form}
                            </button>
                            <TierBadge tier={build.tier} />
                          </span>
                          <span className="flex min-w-0 items-center gap-1 text-xs text-ink-soft">
                            {build.item && <img src={itemSpriteUrl(build.item)} alt="" loading="lazy" className="h-5 w-5 shrink-0 [image-rendering:pixelated]" />}
                            <span className="truncate">{[build.item, build.ability].filter(Boolean).join(' · ')}</span>
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="hidden px-3 py-2 lg:table-cell"><Moves moves={build.moves} typeOf={typeOf} /></td>
                    <td className="px-2 py-2 sm:px-3">
                      <span className={`${NUM} block text-ink`}>{build.teams}</span>
                      <span className={`${NUM} hidden text-xs text-ink-soft sm:block`}>{pct(build.share_of_species, 0)} da forma</span>
                    </td>
                    <td className="px-2 py-2 sm:px-3"><WinRate build={build} /></td>
                    <td className="hidden px-3 py-2 sm:table-cell"><Coverage build={build} /></td>
                  </tr>
                  {expanded && (
                    <tr className="border-b border-line bg-ink/[0.03] last:border-b-0">
                      <td colSpan={columns} className="p-0">
                        <Details
                          build={build}
                          entryOf={entryOf}
                          typeOf={typeOf}
                          pointsOrigin={pointsOrigin}
                          formatId={formatId}
                          onOpenTeam={onOpenTeam}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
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
