import { Delta } from './UsageTab';
import { NUM, Sprite, pct } from './championsUi';

function TrendList({ id, title, rows, entryOf, onOpen }) {
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="font-reading text-sm font-semibold text-ink">{title}</h2>
      {rows.length === 0 ? (
        <p className="rounded-sm border border-line px-3 py-4 font-reading text-sm text-muted">Ninguém nesta semana.</p>
      ) : (
        <ol className="divide-y divide-line rounded-sm border border-line">
          {rows.map((row) => (
            <li key={row.name}>
              <button
                type="button"
                onClick={() => onOpen(row.name)}
                className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-1.5 text-left hover:bg-ink/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt"
              >
                <Sprite entry={entryOf(row.name)} />
                <span className="min-w-0">
                  <span className="block truncate font-reading text-sm text-ink">{row.name}</span>
                  <span className={`${NUM} block text-xs text-ink-soft`}>
                    {row.previousTier && row.previousTier !== row.tier ? `${row.previousTier} → ${row.tier}` : `Tier ${row.tier}`}
                    {' · '}uso {pct(row.usage)} · win {pct(row.win)}
                  </span>
                </span>
                <Delta row={row} />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Aba Tendências: quem mais subiu e mais caiu no rank entre os dois últimos snapshots semanais. */
export default function TrendsTab({ rising, falling, entryOf, onOpen }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <TrendList id="champions-rising" title="Subindo" rows={rising} entryOf={entryOf} onOpen={onOpen} />
      <TrendList id="champions-falling" title="Caindo" rows={falling} entryOf={entryOf} onOpen={onOpen} />
    </div>
  );
}
