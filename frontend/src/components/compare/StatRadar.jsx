import { radarMax, radarPoint, radarPolygon, RADAR_ORDER } from '../../utils/statRadar';
import { statTotal } from '../../utils/compare';
import { formatSlug } from '../../utils/filters';
import { SERIES } from './compareSeries';

// Mais largo que alto: os nomes dos eixos laterais saem para os lados.
const WIDTH = 440;
const HEIGHT = 330;
const FRAME = { cx: WIDTH / 2, cy: HEIGHT / 2, radius: 122 };
const RINGS = [0.25, 0.5, 0.75, 1];
const AXIS_NAMES = { hp: 'HP', atk: 'Ataque', def: 'Defesa', spa: 'Atq. Esp.', spd: 'Def. Esp.', spe: 'Velocidade' };

const hexagon = (ratio) => RADAR_ORDER.map((_, index) => radarPoint(index, ratio, FRAME).join(',')).join(' ');

/**
 * Atributos base no hexágono (preferência "Hexágono" do Comparar): um polígono por Pokémon, na tinta da coluna. Os
 * números ficam na tabela ao lado, para ler o valor exato e o maior de cada atributo.
 */
export default function StatRadar({ entries, statsList, leaders }) {
  const max = radarMax(statsList);
  return (
    <div className="grid items-center gap-4 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Hexágono dos atributos base, de 0 a ${max}`} className="mx-auto w-full max-w-[26rem]">
        {RINGS.map((ratio) => (
          <polygon key={ratio} points={hexagon(ratio)} fill="none" stroke="var(--ink)" strokeOpacity={ratio === 1 ? 0.45 : 0.15} strokeWidth={ratio === 1 ? 1.5 : 1} />
        ))}
        {RADAR_ORDER.map((key, index) => {
          const [x, y] = radarPoint(index, 1, FRAME);
          const [lx, ly] = radarPoint(index, 1.14, FRAME);
          const anchor = Math.abs(lx - FRAME.cx) < 1 ? 'middle' : lx > FRAME.cx ? 'start' : 'end';
          return (
            <g key={key}>
              <line x1={FRAME.cx} y1={FRAME.cy} x2={x} y2={y} stroke="var(--ink)" strokeOpacity="0.15" />
              <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" className="fill-ink font-reading text-[13px] font-semibold">
                {AXIS_NAMES[key]}
              </text>
            </g>
          );
        })}
        {statsList.map((stats, index) =>
          stats ? (
            <polygon
              // A posição é a identidade da coluna: a cor vem dela.
              key={index}
              points={radarPolygon(stats, max, FRAME)}
              fill={SERIES[index]}
              fillOpacity="0.14"
              stroke={SERIES[index]}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          ) : null,
        )}
        <text x={FRAME.cx + 4} y={FRAME.cy - FRAME.radius / 2} className="fill-ink-soft font-reading tabular-nums text-[12px]">{max / 2}</text>
      </svg>

      <table className="w-full font-reading text-sm text-ink">
        <thead>
          <tr className="border-b border-ink/20">
            <th scope="col" className="py-1.5 pr-2 text-left font-semibold text-ink-soft"><span className="sr-only">Atributo</span></th>
            {entries.map((entry, index) => (
              <th key={entry.name} scope="col" className="px-1.5 py-1.5 text-right font-semibold">
                <span className="inline-flex items-center gap-1.5" title={formatSlug(entry.name)}>
                  <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: SERIES[index] }} />
                  <span className="max-w-[6.5rem] truncate">{formatSlug(entry.name)}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...RADAR_ORDER.map((key) => [key, AXIS_NAMES[key], (stats) => stats[key]]), ['total', 'Total', statTotal]].map(([key, label, read]) => (
            <tr key={key} className={key === 'total' ? 'border-t border-ink/20' : ''}>
              <th scope="row" className="py-1 pr-2 text-left font-semibold">{label}</th>
              {statsList.map((stats, index) => {
                const value = stats ? read(stats) : null;
                return (
                  <td key={entries[index].name} className={`px-1.5 py-1 text-right font-reading tabular-nums ${value != null && value === leaders[key] ? 'font-black' : 'text-ink-soft'}`}>
                    {value ?? '–'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
