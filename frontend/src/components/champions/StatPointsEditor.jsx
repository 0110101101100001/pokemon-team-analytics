import { memo, useMemo } from 'react';
import { NATURES, STAT_KEYS, STAT_LABELS, calcStats, natureOf } from '../../utils/stats';
import { MAX_POINTS, MAX_POINTS_TOTAL, clampPoints, pointsFromSet, pointsTotal, toChampionsSet } from '../../utils/teamRules';
import { formatSlug } from '../../utils/filters';

const NUMBER_CLASS =
  'h-8 w-full rounded-sm border-[1.5px] border-ink bg-paper px-1.5 text-center font-mono text-sm tabular-nums text-ink';
const HEAD_CLASS = 'pb-1 text-xs font-bold text-umber';
const SHORTCUT_CLASS =
  'h-7 min-w-9 cursor-pointer rounded-sm border border-ink/30 px-1.5 font-mono text-xs tabular-nums text-ink transition-colors hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt disabled:cursor-default disabled:opacity-40';
const SHORTCUTS = [0, MAX_POINTS];

const natureLabel = ({ name, plus, minus }) =>
  plus ? `${formatSlug(name)} (+${STAT_LABELS[plus]} −${STAT_LABELS[minus]})` : `${formatSlug(name)} (neutra)`;

const totalClass = (nature, key) => {
  if (nature.plus === key) return 'text-good';
  if (nature.minus === key) return 'text-danger';
  return 'text-smeargle-text';
};

/**
 * Natureza e pontos de atributo do Champions (0 a 32 por atributo, 66 no total; nível 50 e IV 31 fixos), com os
 * atributos finais ao lado. Os EVs equivalentes vão junto no set, para o resto do site calcular como sempre.
 */
function StatPointsEditor({ baseStats, set, onChange }) {
  const nature = natureOf(set.nature);
  const points = useMemo(() => pointsFromSet(set), [set]);
  const stats = useMemo(() => (baseStats ? calcStats(baseStats, set) : null), [baseStats, set]);
  const used = pointsTotal(points);
  const remaining = MAX_POINTS_TOTAL - used;

  const setPoints = (key, value) => {
    const next = { ...points, [key]: clampPoints(points, key, value) };
    const { statPoints, evs, ivs, level } = toChampionsSet(set, next);
    onChange({ statPoints, evs, ivs, level });
  };

  return (
    <div>
      <label className="block">
        <span className="paper-label">Natureza</span>
        <select value={set.nature} onChange={(e) => onChange({ nature: e.target.value })} className="paper-field cursor-pointer">
          {NATURES.map((option) => <option key={option.name} value={option.name}>{natureLabel(option)}</option>)}
        </select>
      </label>

      <table className="mt-3 w-full border-separate border-spacing-x-1.5 border-spacing-y-1">
        <thead>
          <tr>
            <th scope="col" className={`${HEAD_CLASS} text-left`}>Atributo</th>
            <th scope="col" className={`${HEAD_CLASS} w-12`}>Base</th>
            <th scope="col" className={`${HEAD_CLASS} w-16`}>Pontos</th>
            <th scope="col" className={`${HEAD_CLASS} w-12 text-right`}>Total</th>
          </tr>
        </thead>
        {STAT_KEYS.map((key) => (
          <tbody key={key}>
            <tr>
              <th scope="row" className="text-left font-reading text-sm font-semibold text-smeargle-text">
                {STAT_LABELS[key]}
                {nature.plus === key && <span className="ml-1 text-good" title="A natureza sobe este atributo">↑</span>}
                {nature.minus === key && <span className="ml-1 text-danger" title="A natureza baixa este atributo">↓</span>}
              </th>
              <td className="text-center font-mono text-sm tabular-nums text-smeargle-textDim">{baseStats?.[key] ?? '—'}</td>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_POINTS}
                  value={points[key]}
                  onChange={(e) => setPoints(key, e.target.value)}
                  aria-label={`Pontos de ${STAT_LABELS[key]}`}
                  className={NUMBER_CLASS}
                />
              </td>
              <td className={`text-right font-mono text-base font-bold tabular-nums ${totalClass(nature, key)}`}>{stats?.[key] ?? '—'}</td>
            </tr>
            <tr>
              <td colSpan={4} className="pb-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="range"
                    min={0}
                    max={MAX_POINTS}
                    value={points[key]}
                    onChange={(e) => setPoints(key, e.target.value)}
                    aria-label={`Pontos de ${STAT_LABELS[key]} (slider)`}
                    className="h-7 min-w-0 flex-1 cursor-pointer accent-[var(--accent)]"
                  />
                  {SHORTCUTS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPoints(key, value)}
                      disabled={points[key] === value}
                      aria-label={`${value} pontos em ${STAT_LABELS[key]}`}
                      className={SHORTCUT_CLASS}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </td>
            </tr>
          </tbody>
        ))}
      </table>

      <div className="mt-1.5 flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-sm border border-umber/20 bg-page" aria-hidden="true">
          <div
            className={`h-full rounded-sm transition-[width] duration-200 motion-reduce:transition-none ${remaining > 0 ? 'bg-smeargle-olive' : 'bg-sepia'}`}
            style={{ width: `${(used / MAX_POINTS_TOTAL) * 100}%` }}
          />
        </div>
        <p className="shrink-0 font-mono text-xs font-bold tabular-nums text-umber" aria-live="polite">
          {used}/{MAX_POINTS_TOTAL} pontos
          <span className="font-reading font-semibold">{remaining > 0 ? ` · faltam ${remaining}` : ' · completo'}</span>
        </p>
      </div>
    </div>
  );
}

export default memo(StatPointsEditor);
