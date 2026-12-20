import { useCallback, useEffect, useMemo, useState } from 'react';
import BrushLoader from '../components/BrushLoader';
import './champions.css';
import UsageTab from '../components/champions/UsageTab';
import TeamsTab from '../components/champions/TeamsTab';
import SpeedTab from '../components/champions/SpeedTab';
import TrendsTab from '../components/champions/TrendsTab';
import { EmptyState, FIELD, FormatOptions, PageTabs, SourceLine, formatDate, localDay } from '../components/champions/championsUi';
import {
  CHAMPIONS_SOURCE, LIMITLESS_SOURCE, PIKALYTICS_SOURCE, defaultFormat, fetchChampionsBuilds, fetchChampionsRoster,
  fetchChampionsSnapshots, fetchChampionsTeams, fetchChampionsUsage, fetchChampionsWinRates, previousFormat,
} from '../services/championsMeta';
import { useChampionsFormats } from '../hooks/useChampionsFormats';
import { useHashParamState } from '../hooks/useHashParam';
import { SHEET_FORMAT_PARAM } from '../navigation/sheetParams';
import { dayAndMonth, entriesBySmogonName, nextSync, trends, usageBoard, weekdayAndDay } from '../utils/champions';

const TABS = [
  { value: 'uso', label: 'Uso' },
  { value: 'times', label: 'Times' },
  { value: 'velocidade', label: 'Velocidade' },
  { value: 'tendencias', label: 'Tendências' },
];
const TAB_VALUES = TABS.map((tab) => tab.value);
const TOP_SPEED = 20;
const NO_TEAMS = { summary: null, teams: [] };
const LIMITLESS_URL = 'https://play.limitlesstcg.com';
const integer = new Intl.NumberFormat('pt-BR');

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

/** Linha embaixo do título: "Uso: Pikalytics · semana 3 · Times: Limitless, 7.135 times · atualizado em 19/12/2026". */
function sourceSummary(board, data) {
  const parts = [];
  if (board.source === 'pikalytics') {
    const week = data.snapshots.week?.match(/\d+/)?.[0];
    parts.push(`Uso: ${PIKALYTICS_SOURCE}`, ...(week ? [`semana ${week}`] : []));
  } else if (data.usage.date) {
    parts.push('Uso: Smogon', formatDate(data.usage.date));
  }
  const { summary } = data.teams;
  if (summary?.teams) parts.push(`Times: ${LIMITLESS_SOURCE}, ${integer.format(summary.teams)} times`);
  const updated = [board.source === 'pikalytics' ? data.snapshots.date : null, summary?.computed_at && localDay(summary.computed_at)]
    .filter(Boolean).sort().at(-1);
  if (updated) parts.push(`atualizado em ${formatDate(updated)}`);
  return parts.join(' · ');
}

/** Período dos times: os últimos 28 dias ou, em um formato encerrado, as datas da janela dele (o fim não entra). */
function teamsPeriod(format, summary) {
  if (format.active || !summary?.window_end) return 'nos últimos 28 dias';
  const last = new Date(Date.parse(summary.window_end) - 24 * 60 * 60 * 1000).toISOString();
  return `de ${formatDate(summary.window_start.slice(0, 10))} a ${formatDate(last.slice(0, 10))}`;
}

/** Aviso de uma aba sem dados, em texto para quem usa o site. */
function emptyMessage(tab, format, snapshots) {
  const { label } = format;
  if (tab === 'uso') return `Ainda não há dados de uso de ${label}.`;
  if (tab === 'velocidade') return `Ainda não há a lista de Pokémon liberados em ${label}.`;
  if (tab === 'times') {
    if (format.mode === 'singles') return `Não há times de torneio de ${label}: os torneios com listas públicas de times são de duplas (VGC).`;
    return format.active
      ? `Ainda não há times de torneio de ${label}. A próxima atualização é ${weekdayAndDay(nextSync())}.`
      : `Não há times de torneio de ${label}.`;
  }
  if (!snapshots.date) return `Não há dados semanais de ${label} para comparar.`;
  if (!format.active) return `Não há duas semanas de dados de ${label} para comparar.`;
  const after = new Date(Math.max(Date.now(), Date.parse(`${snapshots.date}T00:00:00Z`)));
  return `As tendências aparecem depois de duas semanas de dados. Primeira comparação: ${dayAndMonth(nextSync(after))}.`;
}

/** Referência do Pokémon Champions: uso, times de torneio, velocidade e tendências de um formato. */
export default function ChampionsSection({ pokemonList, onSelectPokemon, onOpenTeam }) {
  const { formats, error: formatsError } = useChampionsFormats();
  const [chosen, setChosen] = useHashParamState(SHEET_FORMAT_PARAM, null);
  const format = formats ? formats.find((row) => row.id === chosen) ?? defaultFormat(formats) : null;
  const previous = format ? previousFormat(formats, format) : null;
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
      teamMegas: data.teams.summary?.megas ?? [],
    })
    : { source: null, megaSource: null, rows: [] }), [done, data]);

  const entryOf = useMemo(() => {
    if (!done) return () => null;
    const names = [
      ...data.usage.rows.map((row) => row.name),
      ...board.rows.flatMap((row) => [row.name, ...row.megas.map((mega) => mega.name)]),
      ...data.roster.map((row) => row.pokemon),
      ...data.teams.teams.flatMap((team) => team.pokemon.flatMap((member) => [member.form, member.species])),
      ...data.builds.flatMap((build) => [build.form, ...build.super_effective, ...build.resisted, ...build.partners.map((partner) => partner.pokemon)]),
    ];
    return entriesBySmogonName(pokemonList, names);
  }, [done, data, board, pokemonList]);

  const movement = useMemo(() => trends(board.rows), [board]);
  const topSpecies = useMemo(() => new Set(board.rows.slice(0, TOP_SPEED).map((row) => row.name)), [board]);

  const openSheet = useCallback((name, sheetTab) => {
    const entry = entryOf(name);
    if (entry) onSelectPokemon(entry.name, { sheet: { tab: sheetTab, mode: 'champions', format: format?.id } });
  }, [entryOf, onSelectPokemon, format]);
  const openCompetitive = useCallback((name) => openSheet(name, 'competitivo'), [openSheet]);

  // O que cada aba tem. O aviso de uma aba vazia leva ao formato anterior quando ele tem esse dado.
  const ready = done && {
    uso: board.rows.length > 0,
    times: data.teams.teams.length > 0,
    velocidade: data.roster.length > 0,
    tendencias: board.source === 'pikalytics' && Boolean(data.snapshots.previous),
  };
  const previousHas = previous && {
    uso: Boolean(previous.data.usageMonth || previous.data.snapshots),
    times: previous.data.teams > 0,
    tendencias: previous.data.snapshots >= 2,
  };
  const toPrevious = (key) => (previousHas?.[key] ? { label: 'Ver formato anterior', onClick: () => setChosen(previous.id) } : undefined);
  const nothing = ready && !Object.values(ready).some(Boolean);

  let body;
  if (formats?.length === 0) {
    body = (
      <EmptyState>
        {formatsError ? 'Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.' : 'Ainda não há dados do Pokémon Champions.'}
      </EmptyState>
    );
  } else if (!formats || data.status === 'loading' || data.status === 'idle') {
    body = <BrushLoader label="Carregando o Champions..." className="py-12" />;
  } else if (data.status === 'error') {
    body = <EmptyState>Não foi possível carregar este formato agora. Tente de novo em instantes.</EmptyState>;
  } else if (nothing) {
    const anyPrevious = previousHas && Object.values(previousHas).some(Boolean);
    body = (
      <EmptyState action={anyPrevious ? { label: 'Ver formato anterior', onClick: () => setChosen(previous.id) } : undefined}>
        Ainda não há dados de {format.label}.
      </EmptyState>
    );
  } else if (!ready[tab]) {
    body = (
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        <EmptyState action={toPrevious(tab)}>{emptyMessage(tab, format, data.snapshots)}</EmptyState>
      </div>
    );
  } else {
    body = (
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-3">
        {tab === 'uso' && (
          <UsageTab
            board={board}
            builds={data.builds}
            source={speciesSource(board, data)}
            entryOf={entryOf}
            onOpen={openCompetitive}
            formatId={format.id}
            onOpenTeam={onOpenTeam}
          />
        )}
        {tab === 'times' && (
          <>
            <TeamsTab data={data.teams} period={teamsPeriod(format, data.teams.summary)} entryOf={entryOf} formatId={format.id} onOpenTeam={onOpenTeam} />
            <SourceLine>
              Listas públicas de times dos torneios com 16 jogadores ou mais {teamsPeriod(format, data.teams.summary)}, do{' '}
              <a href={LIMITLESS_URL} target="_blank" rel="noreferrer" className="text-accent-text underline-offset-2 hover:underline">{LIMITLESS_SOURCE}</a>,
              atualizadas em {formatDate(localDay(data.teams.summary.computed_at))}. Ordem dos melhores times: taxa de
              vitória × log2(jogadores) × bônus de colocação (campeão 1; top 4 0,9; top 8 0,8; os outros 0,6).
            </SourceLine>
          </>
        )}
        {tab === 'velocidade' && <SpeedTab roster={data.roster} entryOf={entryOf} top={topSpecies} onOpen={openCompetitive} />}
        {tab === 'tendencias' && (
          <>
            <TrendsTab rising={movement.rising} falling={movement.falling} entryOf={entryOf} onOpen={openCompetitive} />
            <SourceLine>
              Variação de posição no tier list do {PIKALYTICS_SOURCE} entre {formatDate(data.snapshots.previous.date)} e{' '}
              {formatDate(data.snapshots.date)}.
            </SourceLine>
          </>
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
              <FormatOptions formats={formats} />
            </select>
          )}
        </div>
        {/* Altura reservada enquanto o formato carrega, para as abas não pularem quando a linha aparece. */}
        <p className="min-h-4 font-reading text-xs text-muted">{done ? sourceSummary(board, data) : ''}</p>
      </header>
      {!nothing && formats?.length !== 0 && <PageTabs tabs={TABS} value={tab} onChange={setTab} label="Seções do Champions" />}
      {body}
    </div>
  );
}
