import { memo } from 'react';
import ShowMoreButton from '../ShowMoreButton';
import { LearnersRow, LearnersToggle } from '../moves/LearnersToggle';
import { useIncrementalList } from '../../hooks/useIncrementalList';
import { CELL, CLICKABLE_ROW, HEAD, ROW, ROW_NAME_BUTTON, rowClick } from '../moves/moveTableStyles';
import { formatSlug } from '../../utils/filters';
import EmptyState from '../EmptyState';
import { categoryLabel } from '../../data/abilityCategories';
import { useEffectTranslation } from '../../hooks/useEffectTranslation';
import EffectTranslationToggle from '../EffectTranslationToggle';

const COLUMN_COUNT = 4;
// Linhas montadas por lote; as seguintes entram conforme a tabela rola.
const BATCH_SIZE = 60;

const HOLDER_COPY = {
  loading: 'Procurando quem tem...',
  count: (total) => (total === 1 ? 'Pokémon tem' : 'Pokémon têm'),
  empty: 'Nenhum Pokémon tem esta habilidade.',
};

const holdersPanelId = (ability) => `tem-${ability}`;

// `translated`: o efeito traduzido por IA, ou null para o texto em inglês da PokéAPI.
const AbilityRow = memo(function AbilityRow({ ability, translated, open, onToggle, onSelectAbility, holdersQuery, entryByName, onSelectPokemon }) {
  const { slug, generation, effect, holders, categories, matchedPokemon } = ability;
  const panelId = holdersPanelId(slug);
  return (
    <>
      <tr onClick={rowClick(() => onSelectAbility(slug))} className={`${ROW} ${CLICKABLE_ROW} ${open ? 'bg-olive/10' : ''}`}>
        <td className={`${CELL} whitespace-nowrap`}>
          <button type="button" onClick={() => onSelectAbility(slug)} className={ROW_NAME_BUTTON}>
            {formatSlug(slug)}
          </button>
          {categories.length > 0 && (
            <span className="mt-0.5 block whitespace-normal font-reading text-xs text-ink-soft">{categories.map(categoryLabel).join(' · ')}</span>
          )}
          {matchedPokemon && (
            <span className="mt-0.5 block whitespace-normal font-reading text-xs text-ink-soft">
              Tem: <span className="font-semibold text-ink">{matchedPokemon.slice(0, 4).map(formatSlug).join(', ')}{matchedPokemon.length > 4 ? '…' : ''}</span>
            </span>
          )}
        </td>
        <td lang={translated ? 'pt-BR' : 'en'} className={`${CELL} text-smeargle-textDim max-md:hidden`}>{translated?.text || effect || '—'}</td>
        <td className={`${CELL} whitespace-nowrap text-right max-sm:hidden`}>
          <span className="font-mono tabular-nums">{generation}</span>ª
        </td>
        <td className={`${CELL} text-right`}>
          <LearnersToggle
            move={slug}
            open={open}
            panelId={panelId}
            onToggle={() => onToggle(slug)}
            count={holders.length}
            label={`${holders.length} Pokémon com ${formatSlug(slug)}`}
          />
        </td>
      </tr>
      {open && (
        <LearnersRow
          columns={COLUMN_COUNT}
          id={panelId}
          move={slug}
          query={holdersQuery(slug)}
          copy={HOLDER_COPY}
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
        />
      )}
    </>
  );
});

/**
 * Todas as habilidades, no desenho da tabela de golpes. O nome abre os detalhes da habilidade e o número de Pokémon
 * abre, logo abaixo da linha, quem a tem (a oculta vem marcada).
 * `abilities`: [{ slug, generation, effect, holders }].
 */
function AbilityTable({ abilities, openAbility, onToggleAbility, onSelectAbility, holdersQuery, entryByName, onSelectPokemon }) {
  const batch = useIncrementalList(abilities, BATCH_SIZE);
  const translation = useEffectTranslation('ability');

  if (abilities.length === 0) {
    return <EmptyState copy="abilities" />;
  }

  return (
    <>
      <div className="paper-card table-scroll max-lg:overflow-x-auto">
        <table className="w-full border-collapse font-reading text-sm text-smeargle-text">
          <thead>
            <tr className="border-b border-umber/20 text-left">
              <th scope="col" className={HEAD}>Habilidade</th>
              <th scope="col" className={`${HEAD} max-md:hidden`}>
                Efeito <EffectTranslationToggle on={translation.on && translation.ready} onToggle={translation.toggle} className="ml-1" />
              </th>
              <th scope="col" className={`${HEAD} text-right max-sm:hidden`}>Geração</th>
              <th scope="col" className={`${HEAD} text-right`}>Pokémon</th>
            </tr>
          </thead>
          <tbody>
            {batch.visible.map((ability) => (
              <AbilityRow
                key={ability.slug}
                ability={ability}
                translated={translation.translate(ability.slug)}
                open={ability.slug === openAbility}
                onToggle={onToggleAbility}
                onSelectAbility={onSelectAbility}
                holdersQuery={holdersQuery}
                entryByName={entryByName}
                onSelectPokemon={onSelectPokemon}
              />
            ))}
          </tbody>
        </table>
      </div>
      <ShowMoreButton list={batch} />
    </>
  );
}

export default memo(AbilityTable);
