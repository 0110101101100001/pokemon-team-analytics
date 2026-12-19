import { metaSpeeds, speedTiers } from '../../utils/championsStats';
import { formatPercent } from '../../utils/formatPercent';
import { NUM } from './championsUi';

/** Velocidade no Champions (nível 50): neutra, positiva e Scarf, e a mais comum no meta pelos spreads do chaos. */
export default function ChampionsSpeed({ base, spreads }) {
  if (base == null) return null;
  const tiers = speedTiers(base);
  const [common] = metaSpeeds(base, spreads);
  const cells = [
    { label: 'Neutra', value: tiers.neutral },
    { label: 'Positiva', value: tiers.positive },
    { label: 'Scarf', value: tiers.scarf },
  ];
  return (
    <section aria-label="Velocidade no Champions" className="space-y-2">
      <h3 className="font-reading text-sm font-semibold text-ink">Velocidade</h3>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
        {cells.map((cell) => (
          <div key={cell.label} className="bg-surface px-3 py-2">
            <dt className="font-reading text-xs text-ink-soft">{cell.label}</dt>
            <dd className={`${NUM} text-base text-ink`}>{cell.value}</dd>
          </div>
        ))}
        <div className="bg-surface px-3 py-2">
          <dt className="font-reading text-xs text-ink-soft">Mais comum no meta</dt>
          <dd className={`${NUM} text-base text-ink`}>
            {common ? <>{common.speed} <span className="text-xs text-ink-soft">({formatPercent(common.percent, 0)} dos spreads)</span></> : '—'}
          </dd>
        </div>
      </dl>
      <p className="font-reading text-xs text-muted">
        Base {base}. Nível 50, IV 31; neutra e positiva com 32 pontos em Velocidade, Scarf sobre a positiva.
      </p>
    </section>
  );
}
