import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SpeedTierView } from '../SpeedTierTable';
import { championsSnapshotsQuery, championsUsageQuery } from '../../hooks/championsQueries';
import { isMega } from '../../services/championsMeta';
import { queryClient } from '../../services/queryClient';
import { baseStatsOf, battleDataQuery } from '../../utils/battleData';
import { entriesBySmogonName } from '../../utils/champions';
import { metaSpeeds, speedTiers } from '../../utils/championsStats';
import { MEGAS } from '../../utils/megas';
import { toPokeApiSlug } from '../../utils/slug';
import { SCARF_MIN_USAGE, SPEED_TIER_SIZE, boostedSpeed } from '../../utils/speedTiers';

const MEGA_BY_SLUG = new Map(MEGAS.map((mega) => [mega.name, mega]));

const NO_META = { chaos: false, tiers: [] };

const INVESTMENTS = [
  { value: 'common', label: 'Spread mais usado' },
  { value: 'positive', label: 'Máxima (32 pontos, natureza +Vel.)' },
  { value: 'neutral', label: 'Neutra (32 pontos)' },
  { value: 'trickRoom', label: 'Mínima (Trick Room)' },
];

/**
 * Os mais usados do formato com a velocidade de cada um. Com o uso da Smogon, cada um leva o spread mais comum e a
 * coluna Scarf vale para quem usa Choice Scarf em pelo menos 5% dos sets; só com o tier list do Pikalytics (que não tem
 * spreads), todos vão com a velocidade máxima. As Megas usam a velocidade da forma Mega.
 */
function metaOf({ usage, snapshots, battleData, entries }) {
  const chaos = usage.rows.length > 0;
  const rows = chaos
    ? usage.rows.map((row) => ({ name: row.name, usage: Number(row.usage_percent) || 0, spreads: row.spreads, items: row.items }))
    : (snapshots?.rows ?? []).map((row) => ({ name: row.pokemon, usage: Number(row.usage_percent) || 0 }));
  const entryOf = entriesBySmogonName([...entries.values()], rows.map((row) => row.name));
  const tiers = [];
  for (const row of rows) {
    if (tiers.length === SPEED_TIER_SIZE) break;
    const entry = entryOf(row.name);
    const mega = isMega(row.name) ? MEGA_BY_SLUG.get(toPokeApiSlug(row.name)) : null;
    const base = mega ? mega.stats[5] : entry && baseStatsOf(battleData, entry.id)?.spe;
    if (!entry || base == null) continue;
    const speed = metaSpeeds(base, row.spreads)[0]?.speed ?? speedTiers(base).positive;
    const scarfUsage = row.items?.['Choice Scarf'] ?? 0;
    tiers.push({
      name: row.name,
      entryName: mega ? mega.name : entry.name,
      id: mega ? mega.id : entry.id,
      usage: row.usage,
      speed,
      scarfUsage,
      scarfSpeed: scarfUsage >= SCARF_MIN_USAGE ? boostedSpeed(speed, { scarf: true }) : null,
    });
  }
  return { chaos, tiers: tiers.sort((a, b) => b.speed - a.speed) };
}

/** "Velocidade no meta" da Competitivo no modo Champions: a mesma tabela da Smogon, no nível 50 e com pontos. */
export default function ChampionsSpeedTable({ formatId, formatLabel, pokemonName, pokemonId, base, spreads, entries, onSelectPokemon }) {
  const usage = useQuery(championsUsageQuery(formatId), queryClient);
  const snapshots = useQuery(championsSnapshotsQuery(formatId), queryClient);
  const battle = useQuery(battleDataQuery, queryClient);
  // O tier list é um acréscimo: se ele falhar, a tabela segue com o uso da Smogon.
  const loaded = Boolean(entries && usage.data && battle.data && !snapshots.isPending);
  const meta = useMemo(
    () => (loaded ? metaOf({ usage: usage.data, snapshots: snapshots.data, battleData: battle.data, entries }) : NO_META),
    [loaded, usage.data, snapshots.data, battle.data, entries],
  );

  if (base == null) return null;
  const [common] = metaSpeeds(base, spreads);
  const tiers = speedTiers(base);
  const investments = INVESTMENTS.filter((option) => option.value !== 'common' || common);
  const ownSpeedOf = (investment) => (investment === 'common' ? common?.speed : tiers[investment]) ?? tiers.positive;

  return (
    <SpeedTierView
      status={usage.isError || battle.isError ? 'error' : loaded ? 'ready' : 'loading'}
      tiers={meta.tiers}
      pokemonName={pokemonName}
      pokemonId={pokemonId}
      investments={investments}
      defaultInvestment={common ? 'common' : 'positive'}
      ownSpeedOf={ownSpeedOf}
      onSelectPokemon={onSelectPokemon}
      emptyText={`Sem dados de uso em ${formatLabel}.`}
      errorText="Não foi possível carregar o meta deste formato agora."
      description={`Os ${SPEED_TIER_SIZE} mais usados de ${formatLabel}, no nível 50 e sem Tailwind, ${
        meta.chaos ? 'cada um com o spread mais comum' : 'cada um com a velocidade máxima (o tier list do Pikalytics não traz spreads)'
      }. Base ${base}: neutra ${tiers.neutral}, positiva ${tiers.positive}, Scarf ${tiers.scarf}, Trick Room ${tiers.trickRoom}.`}
    />
  );
}
