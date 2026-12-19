import { EmptyState, NUM, Sprite, pct } from './championsUi';

function Cores({ cores, legend, entryOf }) {
  if (!cores.length) return null;
  return (
    <section aria-labelledby="champions-cores" className="space-y-2">
      <h2 id="champions-cores" className="font-reading text-sm font-semibold text-ink">Cores</h2>
      <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
        {cores.map(({ pokemon: [first, second], percent }) => (
          <li key={`${first}|${second}`} className="flex items-center justify-between gap-2 bg-surface px-3 py-2" title={`${first} + ${second}`}>
            <span className="flex items-center">
              <Sprite entry={entryOf(first)} title={first} />
              <Sprite entry={entryOf(second)} title={second} />
              <span className="sr-only">{first} e {second}</span>
            </span>
            <span className={`${NUM} text-sm text-ink`}>{pct(percent, 0)}</span>
          </li>
        ))}
      </ol>
      <p className="font-reading text-xs text-muted">{legend}</p>
    </section>
  );
}

function Team({ team, entryOf, onOpenSets }) {
  const record = team.wins != null ? `${team.wins}-${team.losses}` : team.record;
  const link = team.event_url ?? team.source_url;
  return (
    <li className="space-y-1 bg-surface px-3 py-2.5">
      <p className="truncate font-reading text-sm text-ink">
        <strong className="font-semibold">{team.player ?? 'Sem nome'}</strong>
        {record && <span className={`${NUM} text-ink-soft`}> · {record}</span>}
        {team.placement && <span className="text-ink-soft"> · {team.placement}</span>}
      </p>
      <p className="truncate font-reading text-xs text-ink-soft" title={team.event}>
        {link ? <a href={link} target="_blank" rel="noreferrer" className="text-accent-text hover:underline">{team.event}</a> : team.event}
      </p>
      <ul className="flex gap-1 pt-0.5">
        {team.pokemon.map((member) => (
          <li key={member.name}>
            <button
              type="button"
              onClick={() => onOpenSets(member.name)}
              title={member.name}
              aria-label={`Sets de ${member.name}`}
              className="block cursor-pointer rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
            >
              <Sprite entry={entryOf(member.name)} size="h-10 w-10" />
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Aba Times: os pares mais comuns e os times de torneio em duas colunas. */
export default function TeamsTab({ teams, cores, coresLegend, entryOf, onOpenSets }) {
  if (!teams.length && !cores.length) return <EmptyState>Nenhum time de torneio importado para este formato.</EmptyState>;
  return (
    <div className="space-y-5">
      <Cores cores={cores} legend={coresLegend} entryOf={entryOf} />
      {teams.length > 0 && (
        <section aria-labelledby="champions-teams" className="space-y-2">
          <h2 id="champions-teams" className="font-reading text-sm font-semibold text-ink">Times de torneio</h2>
          <ul className="grid gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-2">
            {teams.map((team) => <Team key={`${team.event}|${team.player}`} team={team} entryOf={entryOf} onOpenSets={onOpenSets} />)}
            {teams.length % 2 === 1 && <li className="hidden bg-surface md:block" aria-hidden="true" />}
          </ul>
        </section>
      )}
    </div>
  );
}
