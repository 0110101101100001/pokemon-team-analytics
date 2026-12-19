import { useMemo } from 'react';
import BrushLoader from '../BrushLoader';
import ChampionsRankLine from './ChampionsRankLine';
import ChampionsSpeedTable from './ChampionsSpeedTable';
import { EmptyState, FormToggle, NUM, ShareBars, SourceLine, Sprite, formatDate, pct } from './championsUi';
import { useChampionsPokemon } from './useChampionsPokemon';
import { CHAMPIONS_SOURCE } from '../../services/championsMeta';
import { entriesBySmogonName } from '../../utils/champions';
import { formatPoints, natureShares, spreadShares, topShares } from '../../utils/championsStats';
import { MEGAS } from '../../utils/megas';

const TOP = 6;
const MEGA_BY_SLUG = new Map(MEGAS.map((mega) => [mega.name, mega]));
const toSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function Mates({ mates, entryOf, holder, onSelectPokemon }) {
  return (
    <section aria-labelledby="champions-mates" className="space-y-2">
      <h3 id="champions-mates" className="font-reading text-sm font-semibold text-ink">Parceiros de time</h3>
      <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3">
        {mates.map((mate) => {
          const entry = entryOf(mate.name);
          return (
            <li key={mate.name} className="bg-surface">
              <button
                type="button"
                onClick={() => entry && onSelectPokemon?.(entry.name)}
                className="flex w-full cursor-pointer items-center gap-2 px-2 py-1.5 text-left hover:bg-ink/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt"
              >
                <Sprite entry={entry} />
                <span className="min-w-0 flex-1 truncate font-reading text-sm text-ink">{mate.name}</span>
                <span className={`${NUM} text-sm text-ink-soft`}>{pct(mate.percent, 0)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="font-reading text-xs text-muted">% dos times com {holder} que também levam o parceiro.</p>
    </section>
  );
}

/** Aba Competitivo no modo Champions: posição no meta, uso, distribuição de golpes e atributos, parceiros e velocidade. */
export default function ChampionsCompetitive({
  variety, pokemonId, displayName, formatId, formatLabel, baseSpeed, entries, onOpenItem, onOpenAbility, onOpenMove, onSelectPokemon,
}) {
  const { data, form, setForm, stats, megaForm, formOptions, speed } = useChampionsPokemon(variety, formatId, baseSpeed, { withStats: true });
  const value = stats.value;
  const mates = useMemo(() => topShares(value?.teammates, TOP), [value]);
  // `entries`: as entradas da grade por nome (Map), como a ficha recebe.
  const entryOf = useMemo(() => entriesBySmogonName([...(entries?.values() ?? [])], mates.map((mate) => mate.name)), [entries, mates]);

  if (data.status === 'loading') return <BrushLoader label="Carregando o uso no Champions..." className="py-8" />;
  if (data.status === 'error') return <EmptyState>Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.</EmptyState>;
  if (data.status === 'illegal') return <EmptyState>Não está liberado em {formatLabel}.</EmptyState>;

  const holder = megaForm ? form : data.species;
  const distributions = value
    ? [
      { title: 'Golpes', shares: topShares(value.moves, TOP), onSelect: onOpenMove },
      { title: 'Itens', shares: topShares(value.items, TOP), onSelect: onOpenItem },
      { title: 'Habilidades', shares: topShares(value.abilities, TOP), onSelect: onOpenAbility },
      { title: 'Naturezas', shares: natureShares(value.spreads, TOP) },
      { title: 'Pontos de atributo', shares: spreadShares(value.spreads, TOP), render: (spread) => `${spread.nature} · ${formatPoints(spread.points)}` },
    ].filter((group) => group.shares.length)
    : [];

  return (
    <div className="space-y-5">
      <FormToggle value={form} onChange={setForm} options={formOptions} />
      <ChampionsRankLine variety={variety} formatId={formatId} />

      {stats.status === 'loading' && <BrushLoader label="Carregando a distribuição..." className="py-6" />}
      {stats.status === 'done' && !value && (
        <EmptyState>
          {data.usageNames.size
            ? `Sem uso registrado de ${megaForm ? form : displayName} em ${formatLabel} no mês mais recente.`
            : `O Smogon ainda não publicou o uso de ${formatLabel}. A distribuição, os parceiros e a velocidade mais comum aparecem quando sair o primeiro mês.`}
        </EmptyState>
      )}

      {value && (
        <p className="font-reading text-sm text-ink-soft">
          <strong className={`${NUM} text-ink`}>{pct(value.usage_percent, 2)}</strong> dos times de {formatLabel} usam {value.name}.
        </p>
      )}

      {distributions.length > 0 && (
        <section aria-labelledby="champions-distribution" className="space-y-3">
          <h3 id="champions-distribution" className="font-reading text-sm font-semibold text-ink">Distribuição</h3>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {distributions.map((group) => (
              <div key={group.title} className="space-y-2">
                <h4 className="font-reading text-xs font-semibold text-ink-soft">{group.title}</h4>
                <ShareBars shares={group.shares} onSelect={group.onSelect} render={group.render} />
              </div>
            ))}
          </div>
        </section>
      )}

      {mates.length > 0 && <Mates mates={mates} entryOf={entryOf} holder={holder} onSelectPokemon={onSelectPokemon} />}

      <ChampionsSpeedTable
        formatId={formatId}
        formatLabel={formatLabel}
        pokemonName={megaForm ? toSlug(form) : variety.name}
        pokemonId={megaForm ? MEGA_BY_SLUG.get(toSlug(form))?.id ?? pokemonId : pokemonId}
        base={speed}
        spreads={value?.spreads}
        entries={entries}
        onSelectPokemon={onSelectPokemon}
      />

      {value && (
        <SourceLine>
          Uso, distribuição e parceiros: {CHAMPIONS_SOURCE}, {formatDate(value.date)}, partidas do simulador, não do ranked do
          jogo. Os pontos de atributo do Champions vão de 0 a 32 por atributo (66 no total).
        </SourceLine>
      )}
    </div>
  );
}
