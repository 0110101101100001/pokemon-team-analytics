import { memo, useMemo } from 'react';
import {
  MAX_EV, MAX_EV_TOTAL, MAX_IV, NATURES, STAT_KEYS, STAT_LABELS,
  calcStats, clampEv, clampIv, evTotal, natureOf,
} from '../../utils/stats';
import { formatSlug } from '../../utils/filters';
import Hint from '../ui/Hint';

const NUMBER_CLASS =
  'h-8 w-full rounded-sm border-[1.5px] border-ink bg-paper px-1.5 text-center font-mono text-sm tabular-nums text-ink';
const HEAD_CLASS = 'pb-1 text-xs font-bold text-umber';

const natureLabel = ({ name, plus, minus }) =>
  plus ? `${formatSlug(name)} (+${STAT_LABELS[plus]} −${STAT_LABELS[minus]})` : `${formatSlug(name)} (neutra)`;

// Atalhos de EV ao lado do slider: zerar ou investir o máximo em um atributo.
const EV_SHORTCUTS = [0, MAX_EV];
const SHORTCUT_CLASS =
  'h-7 min-w-9 cursor-pointer rounded-sm border border-ink/30 px-1.5 font-mono text-xs tabular-nums text-ink transition-colors hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt disabled:cursor-default disabled:opacity-40';

// ↑ verde no atributo que a natureza sobe, ↓ vermelho no que ela baixa; tocar mostra o que a seta quer dizer.
export function NatureArrow({ up = false }) {
  const text = up ? 'A natureza sobe este atributo' : 'A natureza baixa este atributo';
  return (
    <Hint content={text}>
      <button type="button" aria-label={text} className={`ml-1 cursor-help rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${up ? 'text-good' : 'text-danger'}`}>
        {up ? '↑' : '↓'}
      </button>
    </Hint>
  );
}

function NatureMark({ nature, stat }) {
  if (nature.plus === stat) return <NatureArrow up />;
  if (nature.minus === stat) return <NatureArrow />;
  return null;
}

const totalClass = (nature, key) => {
  if (nature.plus === key) return 'text-good';
  if (nature.minus === key) return 'text-danger';
  return 'text-smeargle-text';
};

/**
 * Natureza, EVs e IVs de um set, com os atributos finais calculados ao lado.
 * `baseStats` nulo (dados ainda carregando) mostra os campos sem os totais.
 */
function StatSpreadEditor({ baseStats, set, onChange }) {
  const nature = natureOf(set.nature);
  const stats = useMemo(() => (baseStats ? calcStats(baseStats, set) : null), [baseStats, set]);
  const used = evTotal(set.evs);
  const remaining = MAX_EV_TOTAL - used;

  const setEv = (key, value) => onChange({ evs: { ...set.evs, [key]: clampEv(set.evs, key, value) } });
  const setIv = (key, value) => onChange({ ivs: { ...set.ivs, [key]: clampIv(value) } });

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
            <th scope="col" className={`${HEAD_CLASS} w-[4.5rem]`}>EV</th>
            <th scope="col" className={`${HEAD_CLASS} w-14`}>IV</th>
            <th scope="col" className={`${HEAD_CLASS} w-12 text-right`}>Total</th>
          </tr>
        </thead>
        {STAT_KEYS.map((key) => (
          // Cada atributo em dois níveis: os números e, embaixo, o slider de EVs (de 4 em 4) com os atalhos 0 e 252.
          <tbody key={key}>
            <tr>
              <th scope="row" className="text-left font-reading text-sm font-semibold text-smeargle-text">
                {STAT_LABELS[key]}
                <NatureMark nature={nature} stat={key} />
              </th>
              <td className="text-center font-mono text-sm tabular-nums text-smeargle-textDim">{baseStats?.[key] ?? '—'}</td>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_EV}
                  step={4}
                  value={set.evs[key]}
                  onChange={(e) => setEv(key, e.target.value)}
                  aria-label={`EVs de ${STAT_LABELS[key]}`}
                  className={NUMBER_CLASS}
                />
              </td>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_IV}
                  value={set.ivs[key]}
                  onChange={(e) => setIv(key, e.target.value)}
                  aria-label={`IV de ${STAT_LABELS[key]}`}
                  className={NUMBER_CLASS}
                />
              </td>
              <td className={`text-right font-mono text-base font-bold tabular-nums ${totalClass(nature, key)}`}>{stats?.[key] ?? '—'}</td>
            </tr>
            <tr>
              <td colSpan={5} className="pb-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="range"
                    min={0}
                    max={MAX_EV}
                    step={4}
                    value={set.evs[key]}
                    onChange={(e) => setEv(key, e.target.value)}
                    aria-label={`EVs de ${STAT_LABELS[key]} (slider)`}
                    className="h-7 min-w-0 flex-1 cursor-pointer accent-[var(--accent)]"
                  />
                  {EV_SHORTCUTS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setEv(key, value)}
                      disabled={set.evs[key] === value}
                      aria-label={`${value} EVs em ${STAT_LABELS[key]}`}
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
            style={{ width: `${(used / MAX_EV_TOTAL) * 100}%` }}
          />
        </div>
        <p className="shrink-0 font-mono text-xs font-bold tabular-nums text-umber" aria-live="polite">
          {used}/{MAX_EV_TOTAL} EVs
          <span className="font-reading font-semibold">{remaining > 0 ? ` · faltam ${remaining}` : ' · completo'}</span>
        </p>
      </div>
    </div>
  );
}

export default memo(StatSpreadEditor);
