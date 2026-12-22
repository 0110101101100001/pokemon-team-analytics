import BrushLoader from '../BrushLoader';
import { BuildCard } from '../PokemonBuilds';
import { EmptyState, FormToggle, SourceLine, formatDate, localDay, pct, usePointsOrigin } from './championsUi';
import { useChampionsPokemon } from './useChampionsPokemon';
import { CHAMPIONS_SOURCE, LIMITLESS_SOURCE } from '../../services/championsMeta';
import { formatPoints, showdownBuildText, usageBuild } from '../../utils/championsStats';

/** Uma build no formato das builds da Smogon: uma opção por campo; os pontos de atributo vão no lugar dos EVs. */
const asSet = (build, name) => ({
  name,
  items: build.item ? [build.item] : [],
  abilities: build.ability ? [build.ability] : [],
  natures: build.nature ? [build.nature] : [],
  evs: build.points ? [build.points] : [],
  ivs: [],
  teraTypes: [],
  moves: build.moves.map((move) => [move]),
});
const fromSet = (set) => ({
  item: set.items[0], ability: set.abilities[0], nature: set.natures[0], points: set.evs[0], moves: set.moves.map(([move]) => move),
});
const toText = (pokemon, set) => showdownBuildText(pokemon, fromSet(set));

function Card({ species, set, subtitle, onOpenItem, onOpenAbility, onOpenMove }) {
  return (
    <BuildCard
      pokemonName={species}
      set={set}
      subtitle={subtitle}
      toText={toText}
      spreadLabel="Pontos"
      renderSpread={formatPoints}
      onOpenItem={onOpenItem}
      onOpenAbility={onOpenAbility}
      onOpenMove={onOpenMove}
    />
  );
}

/**
 * Seção Builds no modo Champions: as builds prontas mais usadas nos times de torneio (Limitless), como as da Smogon.
 * Sem build de torneio (singles, ou menos de 5 times com a mesma build), a build mais usada montada pelo uso da Smogon.
 */
export default function ChampionsBuilds({ variety, displayName, formatId, formatLabel, onOpenItem, onOpenAbility, onOpenMove }) {
  const { data, form, setForm, stats, megaForm, formOptions, stone } = useChampionsPokemon(
    variety, formatId, undefined, { withStats: true, preferBuilds: true },
  );
  const pointsOrigin = usePointsOrigin(formatId);

  if (data.status === 'loading') return <BrushLoader label="Carregando as builds do Champions..." className="py-8" />;
  if (data.status === 'error') return <EmptyState>Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.</EmptyState>;
  if (data.status === 'illegal') return <EmptyState>Não está liberado em {formatLabel}.</EmptyState>;

  const builds = data.builds.filter((build) => (megaForm ? build.form === form : !build.mega)).slice(0, 3);
  const fallback = builds.length ? null : usageBuild(stats.value);
  const holder = megaForm ? form : displayName;
  const cardProps = { species: data.species, onOpenItem, onOpenAbility, onOpenMove };
  const origin = builds.map(pointsOrigin).find(Boolean);

  return (
    <div className="space-y-3">
      <FormToggle value={form} onChange={setForm} options={formOptions} />

      {builds.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
          {builds.map((build, index) => (
            <Card
              key={[build.item, build.ability, ...build.moves].join('|')}
              set={asSet(build, `Build ${index + 1}`)}
              subtitle={`Em ${build.teams} times (${pct(build.share_of_species)} dos times com ${holder})`}
              {...cardProps}
            />
          ))}
        </div>
      )}
      {fallback && (
        <div className="max-w-xl">
          <Card set={asSet(fallback, 'Build mais usada')} subtitle={`Pelo uso de ${holder} em ${formatLabel}`} {...cardProps} />
        </div>
      )}
      {!builds.length && !fallback && (
        stats.status === 'loading' || stats.status === 'idle'
          ? <BrushLoader label="Carregando as builds do Champions..." className="py-8" />
          : <EmptyState>Sem builds de {holder} em {formatLabel}: ele não aparece nas listas de times nem nos dados de uso.</EmptyState>
      )}

      {builds.length > 0 && (
        <SourceLine>
          {megaForm && `${stone} é obrigatória nas builds da forma Mega. `}
          {LIMITLESS_SOURCE}, listas de times de torneio dos últimos 28 dias, calculado em {formatDate(localDay(builds[0].computed_at))}.
          A natureza é a mais comum na build; os pontos são os do spread mais usado no {CHAMPIONS_SOURCE} com essa natureza
          {origin ? ` em ${origin}, porque ${formatLabel} ainda não tem dados da Smogon` : ''} (o Limitless não publica
          pontos). O botão Showdown copia no nível 50.
        </SourceLine>
      )}
      {fallback && (
        <SourceLine>
          Sem builds de torneio para {holder} neste formato. Esta junta o item, a habilidade, os 4 golpes e o spread mais
          usados ({CHAMPIONS_SOURCE}, {formatDate(stats.value.date)}); cada escolha é a mais comum sozinha. O botão Showdown
          copia no nível 50, com os pontos no campo de EVs.
        </SourceLine>
      )}
    </div>
  );
}
