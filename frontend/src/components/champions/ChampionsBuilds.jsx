import BrushLoader from '../BrushLoader';
import { BuildCard } from '../PokemonBuilds';
import { EmptyState, FormToggle, SourceLine, formatDate, pct } from './championsUi';
import { STONE_BY_MEGA, useChampionsPokemon } from './useChampionsPokemon';
import { PIKALYTICS_SOURCE } from '../../services/championsMeta';
import { showdownBuildText } from '../../utils/championsStats';

/** A build do Pikalytics no formato das builds da Smogon: uma opção por campo, sem natureza, EVs nem Tera. */
const asSet = (build, index) => ({
  name: `Build ${index + 1}`,
  items: build.item ? [build.item] : [],
  abilities: build.ability ? [build.ability] : [],
  natures: [],
  evs: [],
  ivs: [],
  teraTypes: [],
  moves: build.moves.map((move) => [move]),
});
const toText = (pokemon, set) => showdownBuildText(pokemon, { item: set.items[0], ability: set.abilities[0], moves: set.moves.map(([move]) => move) });

/** Seção Builds no modo Champions: as builds prontas mais usadas nos times de torneio, como as da Smogon. */
export default function ChampionsBuilds({ variety, displayName, formatId, formatLabel, onOpenItem, onOpenAbility, onOpenMove }) {
  const { data, form, setForm, megaForm, formOptions, stone } = useChampionsPokemon(variety, formatId, undefined, { preferBuilds: true });

  if (data.status === 'loading') return <BrushLoader label="Carregando as builds do Champions..." className="py-8" />;
  if (data.status === 'error') return <EmptyState>Não foi possível consultar os dados do Champions agora. Tente de novo em instantes.</EmptyState>;
  if (data.status === 'illegal') return <EmptyState>Não está liberado em {formatLabel}.</EmptyState>;

  const megaStones = new Set(data.megas.map((mega) => STONE_BY_MEGA.get(mega)));
  const builds = data.builds
    .filter((build) => (megaForm ? build.item === stone : !megaStones.has(build.item)))
    .slice(0, 3);

  return (
    <div className="space-y-3">
      <FormToggle value={form} onChange={setForm} options={formOptions} />

      {builds.length ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
          {builds.map((build, index) => (
            <BuildCard
              key={build.rank}
              pokemonName={data.species}
              set={asSet(build, index)}
              subtitle={`Em ${build.teams} times (${pct(build.share_pct)} dos times com ${data.species})`}
              toText={toText}
              onOpenItem={onOpenItem}
              onOpenAbility={onOpenAbility}
              onOpenMove={onOpenMove}
            />
          ))}
        </div>
      ) : (
        <EmptyState>Sem builds de {megaForm ? form : displayName} em {formatLabel} no snapshot mais recente.</EmptyState>
      )}

      {builds.length > 0 && (
        <SourceLine>
          {megaForm && `${stone} é obrigatória nas builds da forma Mega. `}
          {PIKALYTICS_SOURCE}, listas de times de torneio, snapshot de {formatDate(builds[0].snapshot_date)}. O Pikalytics não
          publica natureza e pontos por build: os mais usados estão na aba Competitivo. O botão Showdown copia no nível 50.
        </SourceLine>
      )}
    </div>
  );
}
