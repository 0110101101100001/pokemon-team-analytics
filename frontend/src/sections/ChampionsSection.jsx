import { useCallback, useEffect, useMemo, useState } from 'react';
import BrushLoader from '../components/BrushLoader';
import './champions.css';
import UsageTab from '../components/champions/UsageTab';
import TeamsTab from '../components/champions/TeamsTab';
import SpeedTab from '../components/champions/SpeedTab';
import TrendsTab from '../components/champions/TrendsTab';
import { EmptyState, FIELD, PageTabs, SourceLine, formatDate } from '../components/champions/championsUi';
import {
  CHAMPIONS_SOURCE, PIKALYTICS_SOURCE, fetchChampionsBuilds, fetchChampionsRoster, fetchChampionsSnapshots,
  fetchChampionsTeams, fetchChampionsUsage, fetchChampionsWinRates,
} from '../services/championsMeta';
import { fetchStaticJson } from '../services/staticData';
import { useChampionsFormats } from '../hooks/useChampionsFormats';
import { useHashParamState } from '../hooks/useHashParam';
import { SHEET_FORMAT_PARAM } from '../navigation/sheetParams';
import { MEGAS } from '../utils/megas';
import {
  entriesBySmogonName, megaByStone, speedRows, teamCores, topCores, trends, usageBoard,
} from '../utils/champions';

const TABS = [
  { value: 'uso', label: 'Uso' },
  { value: 'times', label: 'Times' },
  { value: 'velocidade', label: 'Velocidade' },
  { value: 'tendencias', label: 'Tendências' },
];
const TAB_VALUES = TABS.map((tab) => tab.value);
const STONES = megaByStone(MEGAS);
const TOP_SPEED_HIGHLIGHT = 20;

// Os dados semanais do Pikalytics são um acréscimo: se falharem, a página segue com o uso do Smogon.
async function loadFormat(formatId) {
  const [snapshots, usage, teams, roster, builds] = await Promise.all([
    fetchChampionsSnapshots(formatId).catch(() => ({ date: null, rows: [], previous: null })),
    fetchChampionsUsage(formatId),
    fetchChampionsTeams(formatId),
    fetchChampionsRoster(formatId),
    fetchChampionsBuilds(formatId).catch(() => []),
  ]);
  const winRates = usage.date ? await fetchChampionsWinRates(`${formatId}|${usage.date}`) : {};
  return { snapshots, usage, teams, roster, builds, winRates };
}

function sourceSummary(board, data) {
  if (board.source === 'pikalytics') {
    const week = data.snapshots.week ? `${data.snapshots.week}, ` : '';
    return `${PIKALYTICS_SOURCE}, ${week}atualizado em ${formatDate(data.snapshots.date)}`;
  }
  return data.usage.date ? `${CHAMPIONS_SOURCE}, ${formatDate(data.usage.date)}, partidas do simulador` : null;
}

/** Referência do Pokémon Champions: uso, times de torneio, velocidade e tendências de um formato. */
export default function ChampionsSection({ pokemonList, onSelectPokemon }) {
  const { formats, error: formatsError } = useChampionsFormats();
  const [chosen, setChosen] = useHashParamState(SHEET_FORMAT_PARAM, null);
  const format = formats?.find((row) => row.id === chosen) ?? formats?.[0] ?? null;
  const [tab, setTab] = useHashParamState('aba', 'uso', TAB_VALUES);
  const [data, setData] = useState({ status: 'idle' });
  const [baseStats, setBaseStats] = useState(null);

  useEffect(() => {
    if (!format) return undefined;
    let active = true;
    setData({ status: 'loading' });
    loadFormat(format.id)
      .then((loaded) => { if (active) setData({ status: 'done', ...loaded }); })
      .catch(() => { if (active) setData({ status: 'error' }); });
    return () => { active = false; };
  }, [format]);

  useEffect(() => {
    if (tab !== 'velocidade' || baseStats) return;
    fetchStaticJson('base-stats.json').then(setBaseStats).catch(() => setBaseStats({}));
  }, [tab, baseStats]);

  const done = data.status === 'done';
  const board = useMemo(() => (done
    ? usageBoard({
      snapshot: data.snapshots.rows,
      previous: data.snapshots.previous?.rows ?? [],
      smogonRows: data.usage.rows,
      winRates: data.winRates,
      builds: data.builds,
      stones: STONES,
    })
    : { source: null, rows: [] }), [done, data]);

  const entryOf = useMemo(() => {
    if (!done) return () => null;
    const names = [
      ...data.usage.rows.map((row) => row.name),
      ...board.rows.map((row) => row.name),
      ...data.roster.map((row) => row.pokemon),
      ...data.teams.flatMap((team) => team.pokemon.map((member) => member.name)),
    ];
    return entriesBySmogonName(pokemonList, names);
  }, [done, data, board, pokemonList]);

  const cores = useMemo(() => {
    if (!done) return { list: [], legend: '' };
    if (data.usage.rows.length) {
      return {
        list: topCores(data.usage.rows, 8),
        legend: `Percentual estimado de times do formato com os dois Pokémon, pelos parceiros de time (${CHAMPIONS_SOURCE}, ${formatDate(data.usage.date)}).`,
      };
    }
    return {
      list: data.teams.length ? teamCores(data.teams, 8) : [],
      legend: `Percentual dos ${data.teams.length} times de torneio listados abaixo que levam os dois Pokémon.`,
    };
  }, [done, data]);

  const speed = useMemo(() => {
    if (!done || !baseStats) return [];
    const top = new Set(board.rows.slice(0, TOP_SPEED_HIGHLIGHT).map((row) => row.name));
    return speedRows({ roster: data.roster, entryOf, baseStats, megas: MEGAS, top });
  }, [done, data, baseStats, board, entryOf]);

  const movement = useMemo(() => trends(board.rows), [board]);

  const openSheet = useCallback((name, sheetTab) => {
    const entry = entryOf(name);
    if (entry) onSelectPokemon(entry.name, { sheet: { tab: sheetTab, mode: 'champions', format: format?.id } });
  }, [entryOf, onSelectPokemon, format]);
  const openCompetitive = useCallback((name) => openSheet(name, 'competitivo'), [openSheet]);
  const openSets = useCallback((name) => openSheet(name, 'builds'), [openSheet]);

  const summary = done ? sourceSummary(board, data) : null;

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
            <>
              <UsageTab board={board} entryOf={entryOf} onOpen={openCompetitive} />
              <SourceLine>
                Uso: % dos times que levam o Pokémon (as Megas somam na espécie). Win: % de vitórias nas partidas em que ele
                foi levado.
                {board.source === 'pikalytics' && ' Brought: % das partidas em que foi escolhido entre os levados. Lead: % das partidas em que abriu. Δ semana: posições no rank contra o snapshot anterior.'}
                {' '}Fonte: {summary}.
              </SourceLine>
            </>
          ) : <EmptyState>Sem dados de uso para {format.label}.</EmptyState>
        )}
        {tab === 'times' && (
          <>
            <TeamsTab singles={format.mode === 'singles'} teams={data.teams} cores={cores.list} coresLegend={cores.legend} entryOf={entryOf} onOpenSets={openSets} />
            {data.teams.length > 0 && (
              <SourceLine>Times: {PIKALYTICS_SOURCE}, listas de times de torneio, atualizado em {formatDate(data.teams[0].date)}.</SourceLine>
            )}
          </>
        )}
        {tab === 'velocidade' && (
          baseStats ? (
            <>
              <SpeedTab rows={speed} onOpen={openCompetitive} />
              <SourceLine>
                Nível 50, IV 31. Neutra e positiva com 32 pontos em Velocidade; Scarf (×1,5) e Tailwind (×2) sobre a positiva;
                Trick Room com 0 pontos e natureza negativa. Fundo tingido: os {TOP_SPEED_HIGHLIGHT} mais usados. Roster: Showdown.
              </SourceLine>
            </>
          ) : <BrushLoader label="Carregando os atributos..." className="py-12" />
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
      <header className="space-y-1 px-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="font-serif text-[clamp(1.4rem,6.5vw,1.75rem)] font-black leading-tight tracking-tight text-ink sm:text-4xl">Pokémon Champions</h1>
          {formats?.length > 0 && (
            <select value={format?.id ?? ''} onChange={(e) => setChosen(e.target.value)} aria-label="Formato do Champions" className={`${FIELD} cursor-pointer`}>
              {formats.map((row) => <option key={row.id} value={row.id}>{row.optionLabel}</option>)}
            </select>
          )}
        </div>
        {summary && <p className="font-reading text-xs text-muted">{summary}</p>}
      </header>
      <PageTabs tabs={TABS} value={tab} onChange={setTab} label="Seções do Champions" />
      {body}
    </div>
  );
}
