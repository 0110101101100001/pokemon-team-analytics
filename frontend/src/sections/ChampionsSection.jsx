import { useCallback, useEffect, useMemo, useState } from 'react';
import BrushLoader from '../components/BrushLoader';
import './champions.css';
import UsageTab from '../components/champions/UsageTab';
import TeamsTab from '../components/champions/TeamsTab';
import TrendsTab from '../components/champions/TrendsTab';
import { EmptyState, FIELD, PageTabs, SourceLine, formatDate } from '../components/champions/championsUi';
import {
  CHAMPIONS_SOURCE, LIMITLESS_SOURCE, PIKALYTICS_SOURCE, fetchChampionsBuilds, fetchChampionsRoster,
  fetchChampionsSnapshots, fetchChampionsTeams, fetchChampionsUsage, fetchChampionsWinRates,
} from '../services/championsMeta';
import { useChampionsFormats } from '../hooks/useChampionsFormats';
import { useHashParamState } from '../hooks/useHashParam';
import { SHEET_FORMAT_PARAM } from '../navigation/sheetParams';
import { entriesBySmogonName, trends, usageBoard } from '../utils/champions';

const TABS = [
  { value: 'uso', label: 'Uso' },
  { value: 'times', label: 'Times' },
  { value: 'tendencias', label: 'Tendências' },
];
const TAB_VALUES = TABS.map((tab) => tab.value);

const NO_TEAMS = { summary: null, teams: [] };
const LIMITLESS_URL = 'https://play.limitlesstcg.com';

// O tier list do Pikalytics e os times do Limitless são um acréscimo: se falharem, a página segue com o uso do Smogon.
async function loadFormat(formatId) {
  const [snapshots, usage, teams, roster, builds] = await Promise.all([
    fetchChampionsSnapshots(formatId).catch(() => ({ date: null, rows: [], previous: null })),
    fetchChampionsUsage(formatId),
    fetchChampionsTeams(formatId).catch(() => NO_TEAMS),
    fetchChampionsRoster(formatId),
    fetchChampionsBuilds(formatId).catch(() => []),
  ]);
  const winRates = usage.date ? await fetchChampionsWinRates(`${formatId}|${usage.date}`) : {};
  return { snapshots, usage, teams, roster, builds, winRates };
}

/** Fonte da tabela Por Pokémon: o tier list semanal do Pikalytics ou, sem ele, o uso mensal do Smogon. */
function speciesSource(board, data) {
  if (board.source === 'pikalytics') return `${PIKALYTICS_SOURCE}, tier list de ${formatDate(data.snapshots.date)}`;
  return data.usage.date ? `${CHAMPIONS_SOURCE}, partidas do simulador em ${formatDate(data.usage.date)}` : null;
}

/** Referência do Pokémon Champions: uso, times de torneio e tendências de um formato. */
export default function ChampionsSection({ pokemonList, onSelectPokemon, onOpenTeam }) {
  const { formats, error: formatsError } = useChampionsFormats();
  const [chosen, setChosen] = useHashParamState(SHEET_FORMAT_PARAM, null);
  const format = formats?.find((row) => row.id === chosen) ?? formats?.[0] ?? null;
  const [tab, setTab] = useHashParamState('aba', 'uso', TAB_VALUES);
  const [data, setData] = useState({ status: 'idle' });

  useEffect(() => {
    if (!format) return undefined;
    let active = true;
    setData({ status: 'loading' });
    loadFormat(format.id)
      .then((loaded) => { if (active) setData({ status: 'done', ...loaded }); })
      .catch(() => { if (active) setData({ status: 'error' }); });
    return () => { active = false; };
  }, [format]);

  const done = data.status === 'done';
  const board = useMemo(() => (done
    ? usageBoard({
      snapshot: data.snapshots.rows,
      previous: data.snapshots.previous?.rows ?? [],
      smogonRows: data.usage.rows,
      winRates: data.winRates,
      builds: data.builds,
    })
    : { source: null, rows: [] }), [done, data]);

  const entryOf = useMemo(() => {
    if (!done) return () => null;
    const names = [
      ...data.usage.rows.map((row) => row.name),
      ...board.rows.map((row) => row.name),
      ...data.roster.map((row) => row.pokemon),
      ...data.teams.teams.flatMap((team) => team.pokemon.flatMap((member) => [member.form, member.species])),
      ...data.builds.flatMap((build) => [build.form, ...build.super_effective, ...build.resisted, ...build.partners.map((partner) => partner.pokemon)]),
    ];
    return entriesBySmogonName(pokemonList, names);
  }, [done, data, board, pokemonList]);

  const movement = useMemo(() => trends(board.rows), [board]);

  const openSheet = useCallback((name, sheetTab) => {
    const entry = entryOf(name);
    if (entry) onSelectPokemon(entry.name, { sheet: { tab: sheetTab, mode: 'champions', format: format?.id } });
  }, [entryOf, onSelectPokemon, format]);
  const openCompetitive = useCallback((name) => openSheet(name, 'competitivo'), [openSheet]);


  let body;
  if (formats?.length === 0) {
    body = (
      <EmptyState>
        {formatsError ? 'Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.' : 'Os dados do Pokémon Champions ainda não foram importados.'}
      </EmptyState>
    );
  } else if (!formats || data.status === 'loading' || data.status === 'idle') {
    body = <BrushLoader label="Carregando o Champions..." className="py-12" />;
  } else if (data.status === 'error') {
    body = <EmptyState>Não foi possível carregar este formato agora.</EmptyState>;
  } else {
    body = (
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-3">
        {tab === 'uso' && (
          board.rows.length ? (
            <UsageTab
              board={board}
              builds={data.builds}
              source={speciesSource(board, data)}
              entryOf={entryOf}
              onOpen={openCompetitive}
              formatId={format.id}
              onOpenTeam={onOpenTeam}
            />
          ) : <EmptyState>Sem dados de uso para {format.label}.</EmptyState>
        )}
        {tab === 'times' && (
          <>
            <TeamsTab singles={format.mode === 'singles'} data={data.teams} entryOf={entryOf} formatId={format.id} onOpenTeam={onOpenTeam} />
            {data.teams.teams.length > 0 && (
              <SourceLine>
                Listas públicas de times dos torneios com 16 jogadores ou mais nos últimos 28 dias, do{' '}
                <a href={LIMITLESS_URL} target="_blank" rel="noreferrer" className="text-accent-text underline-offset-2 hover:underline">{LIMITLESS_SOURCE}</a>,
                atualizadas em {formatDate(data.teams.summary.computed_at.slice(0, 10))}. Ordem dos melhores times: taxa de
                vitória × log2(jogadores) × bônus de colocação (campeão 1; top 4 0,9; top 8 0,8; os outros 0,6).
              </SourceLine>
            )}
          </>
        )}
        {tab === 'tendencias' && (
          board.source === 'pikalytics' && data.snapshots.previous ? (
            <>
              <TrendsTab rising={movement.rising} falling={movement.falling} entryOf={entryOf} onOpen={openCompetitive} />
              <SourceLine>
                Variação de rank entre os snapshots de {formatDate(data.snapshots.previous.date)} e {formatDate(data.snapshots.date)} ({PIKALYTICS_SOURCE}).
              </SourceLine>
            </>
          ) : (
            <EmptyState>
              {board.source === 'pikalytics'
                ? `As tendências aparecem a partir do segundo snapshot semanal. O primeiro é de ${formatDate(data.snapshots.date)}.`
                : `As tendências vêm dos snapshots semanais do ${PIKALYTICS_SOURCE}, que ${format.label} ainda não tem.`}
            </EmptyState>
          )
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <header className="px-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="font-serif text-[clamp(1.4rem,6.5vw,1.75rem)] font-black leading-tight tracking-tight text-ink sm:text-4xl">Pokémon Champions</h1>
          {formats?.length > 0 && (
            <select value={format?.id ?? ''} onChange={(e) => setChosen(e.target.value)} aria-label="Formato do Champions" className={`${FIELD} cursor-pointer`}>
              {formats.map((row) => <option key={row.id} value={row.id}>{row.optionLabel}</option>)}
            </select>
          )}
        </div>
      </header>
      <PageTabs tabs={TABS} value={tab} onChange={setTab} label="Seções do Champions" />
      {body}
    </div>
  );
}
