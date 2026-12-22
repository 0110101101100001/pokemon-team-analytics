import { memo, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gauge, Wind } from 'lucide-react';
import BrushLoader from './BrushLoader';
import { thumbnailSpriteUrl } from '../services/api';
import { queryClient } from '../services/queryClient';
import { fetchTopUsage } from '../services/smogonMeta';
import { baseStatsOf, battleDataQuery } from '../utils/battleData';
import { formatSlug } from '../utils/filters';
import { buildSmogonNameIndex } from '../utils/smogon';
import {
  INVESTMENTS, SPEED_TIER_SIZE, boostedSpeed, buildSpeedTiers, placeSpeed, speedStat, tierLevel, topSpread,
} from '../utils/speedTiers';
import { formatPercent } from '../utils/formatPercent';
import Hint from './ui/Hint';

const LABEL = 'font-reading text-xs font-semibold text-ink-soft';
const FIELD = 'paper-field h-9 cursor-pointer pl-2.5 pr-7 font-reading text-sm';
const TOGGLE = 'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border-[1.5px] px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
const TOGGLE_ON = 'border-accent-text font-semibold text-accent-text';
const TOGGLE_OFF = 'border-ink/40 font-medium text-ink hover:border-ink';

const NO_TIERS = [];

/** Os mais usados do tier com a velocidade do spread mais popular de cada um. */
function useSpeedTiers(tier, entries, smogonNames) {
  const usage = useQuery({ queryKey: ['smogon-top', tier], queryFn: () => fetchTopUsage(tier), retry: false }, queryClient);
  const battle = useQuery(battleDataQuery, queryClient);
  const tiers = useMemo(() => {
    if (!usage.data || !smogonNames || !battle.data) return null;
    // Nome na Smogon → entrada da Pokédex.
    const index = buildSmogonNameIndex([...entries.values()], smogonNames);
    const bySmogonName = new Map([...index].map(([entryName, smogonName]) => [smogonName, entries.get(entryName)]));
    const resolve = (name) => {
      const entry = bySmogonName.get(name);
      const stats = entry && baseStatsOf(battle.data, entry.id);
      return stats ? { entryName: entry.name, id: entry.id, baseSpeed: stats.spe } : null;
    };
    return buildSpeedTiers(usage.data, resolve, tierLevel(tier));
  }, [usage.data, smogonNames, battle.data, entries, tier]);

  if (tiers) return { status: 'ready', tiers };
  return { status: usage.isError || battle.isError || !smogonNames ? 'error' : 'loading', tiers: NO_TIERS };
}

function Toggle({ pressed, onClick, icon: Icon, children }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`${TOGGLE} ${pressed ? TOGGLE_ON : TOGGLE_OFF}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children}
    </button>
  );
}

// "a, b e c".
const joinPt = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}` : parts[0]);

function Summary({ speed, place, total }) {
  const parts = [
    `é mais rápido que ${place.outspeeds}`,
    place.ties > 0 && `empata com ${place.ties}`,
    `perde para ${place.outspedBy}`,
  ].filter(Boolean);
  return (
    <p className="font-reading text-[15px] text-ink">
      Com <strong className="font-mono tabular-nums">{speed}</strong> de Velocidade, {joinPt(parts)} dos {total} mais usados.
    </p>
  );
}

// As mesmas colunas no cabeçalho, nas linhas do meta e na linha do próprio Pokémon.
const ROW_COLUMNS = 'grid grid-cols-[1.5rem_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-2 px-2 sm:grid-cols-[2rem_minmax(0,1fr)_4rem_3.5rem_5.5rem]';

function MetaRow({ tier, position, onSelect }) {
  const name = formatSlug(tier.entryName);
  return (
    <li className={`${ROW_COLUMNS} py-1`}>
      <span className="font-mono text-xs tabular-nums text-ink-soft">{position}</span>
      <button
        type="button"
        onClick={() => onSelect(tier.entryName)}
        className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm text-left transition-colors hover:bg-accent/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
      >
        <img src={thumbnailSpriteUrl(tier.id)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />
        <span className="truncate font-reading text-sm text-ink" title={name}>{name}</span>
      </button>
      <span className="hidden text-right font-mono text-xs tabular-nums text-ink-soft sm:block">{formatPercent(tier.usage)}</span>
      <span className="text-right font-mono text-sm font-bold tabular-nums text-ink">{tier.speed}</span>
      {/* No celular, a fatia de quem leva Scarf fica na dica (toque): a coluna estreita deixa espaço para o nome. */}
      {tier.scarfSpeed ? (
        <Hint content={`Choice Scarf em ${formatPercent(tier.scarfUsage, 0)} dos sets`}>
          <button type="button" className="cursor-help text-right font-mono text-xs tabular-nums text-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt">
            {tier.scarfSpeed}<span className="opacity-75 max-sm:hidden"> ({formatPercent(tier.scarfUsage, 0)})</span>
          </button>
        </Hint>
      ) : <span className="text-right font-mono text-xs tabular-nums text-ink-soft">–</span>}
    </li>
  );
}

// Sem posição nem uso próprios: "—" nas duas colunas, para a velocidade ficar alinhada com as outras linhas.
const OwnRow = ({ name, id, speed }) => (
  <li className={`${ROW_COLUMNS} rounded-sm border-[1.5px] border-accent-text bg-accent-text/10 py-1`}>
    <span className="font-mono text-xs tabular-nums text-accent-text" aria-label="Sem posição">—</span>
    <span className="flex min-w-0 items-center gap-1.5">
      <img src={thumbnailSpriteUrl(id)} alt="" width={32} height={32} className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />
      <span className="truncate font-reading text-sm font-semibold text-ink">{name}</span>
    </span>
    <span className="hidden text-right font-mono text-xs tabular-nums text-ink-soft sm:block">—</span>
    <span className="text-right font-mono text-sm font-black tabular-nums text-accent-text">{speed}</span>
    <span className="text-right font-mono text-xs tabular-nums text-ink-soft">—</span>
  </li>
);

/**
 * A tabela: o Pokémon da ficha entre os mais usados do meta (`tiers`, do mais rápido ao mais lento), com o
 * investimento escolhido e Scarf e Tailwind. `ownSpeedOf(investimento)` dá a velocidade dele sem modificadores.
 * Usada pela Smogon (abaixo) e pelo Champions (champions/ChampionsSpeedTable).
 */
export function SpeedTierView({
  status, tiers, pokemonName, pokemonId, investments, defaultInvestment, ownSpeedOf, description, onSelectPokemon,
  emptyText = 'Sem dados de uso neste tier.', errorText = 'Não foi possível carregar o meta deste tier agora.',
}) {
  const [choice, setChoice] = useState(null);
  const investment = investments.some((option) => option.value === choice) ? choice : defaultInvestment;
  const [scarf, setScarf] = useState(false);
  const [tailwind, setTailwind] = useState(false);
  const speed = boostedSpeed(ownSpeedOf(investment), { scarf, tailwind });

  // Ele mesmo sai da lista do meta: aparece uma vez só, na linha destacada.
  const others = useMemo(() => tiers.filter((candidate) => candidate.entryName !== pokemonName), [tiers, pokemonName]);
  const place = placeSpeed(others, speed);
  // A linha dele entra antes do primeiro que não é mais rápido (empatados ficam logo abaixo).
  const insertAt = others.findIndex((candidate) => candidate.speed <= speed);
  const ownIndex = insertAt === -1 ? others.length : insertAt;

  const ownName = formatSlug(pokemonName);
  const ownRow = <OwnRow key="own" name={ownName} id={pokemonId} speed={speed} />;

  return (
    <section className="space-y-3 rounded-md border border-ink/12 bg-surface p-4">
      <header className="space-y-1">
        <h4 className="font-reading text-sm font-bold text-ink">Velocidade no meta</h4>
        <p className="font-reading text-[13px] text-ink-soft">{description}</p>
      </header>

      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-0 grow basis-56">
          <span className={`mb-1 block ${LABEL}`}>Investimento de {ownName}</span>
          <select value={investment} onChange={(e) => setChoice(e.target.value)} className={`${FIELD} w-full`}>
            {investments.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <div role="group" aria-label={`Modificadores de ${ownName}`} className="flex gap-2">
          <Toggle pressed={scarf} onClick={() => setScarf((on) => !on)} icon={Gauge}>Choice Scarf</Toggle>
          <Toggle pressed={tailwind} onClick={() => setTailwind((on) => !on)} icon={Wind}>Tailwind</Toggle>
        </div>
      </div>

      {status === 'loading' && <BrushLoader label="Carregando a tabela de velocidade..." className="py-6" />}
      {status === 'error' && <p className="text-center font-reading text-sm text-danger">{errorText}</p>}
      {status === 'ready' && others.length === 0 && <p className="text-center font-reading text-sm text-ink-soft">{emptyText}</p>}
      {status === 'ready' && others.length > 0 && (
        <>
          <Summary speed={speed} place={place} total={others.length} />
          {/* O cabeçalho gruda sob o topo da ficha; a lista rola com a própria ficha, sem rolagem aninhada. */}
          <div className={`${ROW_COLUMNS} sticky top-[var(--sheet-sticky-h,0px)] z-10 border-b border-ink/25 bg-surface pb-1 pt-2`}>
            <span className={LABEL}>#</span>
            <span className={LABEL}>Pokémon</span>
            <span className={`hidden text-right sm:block ${LABEL}`}>Uso</span>
            <span className={`text-right ${LABEL}`}>Vel.</span>
            <span className={`text-right ${LABEL}`}>Scarf</span>
          </div>
          <ol className="space-y-0.5">
            {others.flatMap((candidate, index) => {
              const row = <MetaRow key={candidate.name} tier={candidate} position={index + 1} onSelect={onSelectPokemon} />;
              return index === ownIndex ? [ownRow, row] : [row];
            })}
            {ownIndex === others.length && ownRow}
          </ol>
        </>
      )}
    </section>
  );
}

/**
 * Onde o Pokémon da ficha fica entre os 50 mais usados do tier da Smogon. Os outros usam o spread mais popular de
 * cada um, sem Tailwind; a coluna Scarf aparece para quem leva Choice Scarf em pelo menos 5% dos sets.
 * `smogonNames`: os nomes que a ficha já buscou (sem eles, a tabela mostra o erro). Uma consulta própria aqui, feita ao
 * montar, poria a ficha de novo em "carregando" e desmontaria a tabela, em laço.
 */
function SpeedTierTable({ tier, pokemonName, pokemonId, baseSpeed, ownSpreads, entries, smogonNames, onSelectPokemon }) {
  const { status, tiers } = useSpeedTiers(tier, entries, smogonNames);
  const ownSpread = topSpread(ownSpreads);
  const investments = Object.entries(INVESTMENTS)
    .filter(([value]) => value !== 'common' || ownSpread)
    .map(([value, option]) => ({ value, label: option.label }));
  const ownSpeedOf = (investment) => {
    const spread = (investment === 'common' ? ownSpread : INVESTMENTS[investment].spread) ?? INVESTMENTS.max.spread;
    return speedStat(baseSpeed, spread, tierLevel(tier));
  };
  return (
    <SpeedTierView
      status={status}
      tiers={tiers}
      pokemonName={pokemonName}
      pokemonId={pokemonId}
      investments={investments}
      defaultInvestment={ownSpread ? 'common' : 'max'}
      ownSpeedOf={ownSpeedOf}
      onSelectPokemon={onSelectPokemon}
      description={`Os ${SPEED_TIER_SIZE} mais usados do tier, cada um com o spread mais popular e sem Tailwind${
        tierLevel(tier) !== 100 ? `, no nível ${tierLevel(tier)}` : ''}.`}
    />
  );
}

export default memo(SpeedTierTable);
