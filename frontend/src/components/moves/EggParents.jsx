import { useEffect, useMemo, useState } from 'react';
import { useGenderless } from '../../hooks/useGenderless';
import { thumbnailSpriteUrl } from '../../services/api';
import { fetchStaticJson } from '../../services/staticData';
import { breedingPartners, eggGroupsOf } from '../../utils/breeding';
import { eggMoveParents, knownBy, wayLabel } from '../../utils/eggParents';
import { formatSlug } from '../../utils/filters';

const NOTE = 'font-reading text-sm text-ink-soft';
// Até a 5ª geração, só o pai passava os golpes ao filhote.
const LAST_FATHER_ONLY_GENERATION = 5;

/** O arquivo do golpe em public/data/egg-parents; undefined enquanto carrega, null se faltar. */
function useEggParentData(move) {
  const [state, setState] = useState({ move: null, data: undefined });
  useEffect(() => {
    let active = true;
    fetchStaticJson(`egg-parents/${move}.json`)
      .then((data) => active && setState({ move, data }))
      .catch(() => active && setState({ move, data: null }));
    return () => { active = false; };
  }, [move]);
  return state.move === move ? state.data : undefined;
}

/**
 * Quem pode passar o golpe de ovo ao Pokémon no jogo: as espécies que cruzam com ele e conhecem o golpe, com o jeito
 * como o conhecem. Um clique abre a ficha do pai.
 */
export default function EggParents({ move, species, entries, game, onSelectPokemon }) {
  const data = useEggParentData(move);
  const genderless = useGenderless();

  const breeding = useMemo(() => (species && genderless && entries ? breedingPartners({
    speciesName: species.name,
    eggGroups: eggGroupsOf(species),
    isGenderless: species.gender_rate === -1,
    entries: [...entries.values()],
    genderless,
  }) : null), [species, genderless, entries]);

  // Quem também só aprende por ovo precisa receber o golpe de outro pai: fica de fora, a não ser que seja o único jeito.
  const { parents, chainOnly } = useMemo(() => {
    if (!breeding || breeding.kind !== 'groups' || data === undefined) return { parents: null, chainOnly: false };
    const all = eggMoveParents(breeding.groups.flatMap((group) => group.partners), knownBy(data, game?.groups ?? []));
    const direct = all.filter(({ way }) => way !== 'e');
    return direct.length > 0 || all.length === 0 ? { parents: direct, chainOnly: false } : { parents: all, chainOnly: true };
  }, [breeding, data, game]);

  if (breeding?.kind === 'none') {
    return (
      <p className={NOTE}>
        {species.is_baby ? 'Bebês não se reproduzem: o golpe vem dos pais da forma evoluída que botou o ovo.' : 'Não se reproduz (grupo Undiscovered).'}
      </p>
    );
  }
  if (breeding?.kind === 'dittoOnly') return <p className={NOTE}>Sem gênero: só cruza com Ditto, que não passa golpes.</p>;
  if (breeding?.kind === 'everyone') return <p className={NOTE}>O Ditto não tem golpes de ovo.</p>;
  if (!parents) return <p className={NOTE}>Procurando os pais...</p>;
  if (parents.length === 0) return <p className={NOTE}>Nenhuma espécie compatível conhece este golpe em {game?.label ?? 'este jogo'}.</p>;

  return (
    <div className="space-y-2">
      <p className={NOTE}>
        Pais em {game.label} · {parents.length}
        {game.generation <= LAST_FATHER_ONLY_GENERATION && ': nesta geração, só o pai passa o golpe.'}
      </p>
      <ul
        className="grid max-h-[min(19rem,55vh)] grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5 overflow-y-auto overscroll-contain p-1"
        aria-label={`Pais que passam ${formatSlug(move)}`}
      >
        {parents.map(({ entry, way }) => {
          const name = formatSlug(entry.name);
          const label = wayLabel(way);
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onSelectPokemon(entry.name)}
                aria-label={`Abrir a ficha de ${name} (${label.title.toLowerCase()})`}
                title={`${name}: ${label.title.toLowerCase()}`}
                className="flex w-full cursor-pointer flex-col items-center rounded-sm border border-umber/20 bg-paper pb-1 transition-colors hover:border-umber/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
              >
                <img src={thumbnailSpriteUrl(entry.id)} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 object-contain [image-rendering:pixelated]" />
                <span className="w-full truncate px-0.5 text-center font-reading text-xs leading-tight text-ink">{name}</span>
                <span className="font-mono text-[11px] font-semibold text-umber">{label.text}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {chainOnly && (
        <p className={NOTE}>Nenhuma espécie compatível aprende o golpe direto: todas também só o recebem por ovo, de outro pai antes.</p>
      )}
    </div>
  );
}
