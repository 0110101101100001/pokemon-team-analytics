import { memo } from 'react';
import { LearnersRow, LearnersToggle } from './LearnersToggle';
import PokemonTypeBadge from '../PokemonTypeBadge';
import ShowMoreButton from '../ShowMoreButton';
import { useIncrementalList } from '../../hooks/useIncrementalList';
import { formatSlug } from '../../utils/filters';
import { CELL, DAMAGE_CLASS_LABELS, HEAD, MOVE_NAME_BUTTON, ROW } from './moveTableStyles';
import EmptyState from '../EmptyState';

const COLUMN_COUNT = 7;
// Linhas montadas por lote; as seguintes entram conforme a tabela rola.
const BATCH_SIZE = 60;

const learnersPanelId = (move) => `aprendem-${move}`;

const MoveRow = memo(function MoveRow({ move, open, onToggle, onSelectMove, entryByName, onSelectPokemon }) {
  const { slug, type, damageClass, power, accuracy, pp } = move;
  const panelId = learnersPanelId(slug);
  return (
    <>
      <tr className={`${ROW} ${open ? 'bg-olive/10' : ''}`}>
        <td className={CELL}>
          <button type="button" onClick={() => onSelectMove(slug)} className={MOVE_NAME_BUTTON}>
            {formatSlug(slug)}
          </button>
        </td>
        <td className={CELL}>{type && <PokemonTypeBadge type={type} />}</td>
        <td className={`${CELL} text-smeargle-textDim max-sm:hidden`}>{DAMAGE_CLASS_LABELS[damageClass] ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums`}>{power ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-sm:hidden`}>{accuracy ? `${accuracy}%` : '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-md:hidden`}>{pp ?? '—'}</td>
        <td className={`${CELL} text-right`}>
          <LearnersToggle move={slug} open={open} panelId={panelId} onToggle={() => onToggle(slug)} />
        </td>
      </tr>
      {open && (
        <LearnersRow
          columns={COLUMN_COUNT}
          id={panelId}
          move={slug}
          withMethods
          entryByName={entryByName}
          onSelectPokemon={onSelectPokemon}
        />
      )}
    </>
  );
});

/**
 * Todos os golpes, no desenho da tabela de TMs. O nome abre os detalhes do golpe e o botão "Pokémon"
 * abre, logo abaixo da linha, quem o aprende. `moves`: [{ slug, type, damageClass, power, accuracy, pp }].
 */
function MoveTable({ moves, openMove, onToggleMove, onSelectMove, entryByName, onSelectPokemon, onClearFilters }) {
  const batch = useIncrementalList(moves, BATCH_SIZE);

  if (moves.length === 0) {
    return <EmptyState copy="moves" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  return (
    <>
      {/* Largura de leitura: em telas largas as colunas se espalhavam e o botão "Pokémon" ia para a outra ponta. */}
      <div className="paper-card max-w-5xl overflow-x-auto">
        <table className="w-full border-collapse font-reading text-sm text-smeargle-text">
          <thead>
            <tr className="border-b border-umber/20 text-left">
              <th scope="col" className={HEAD}>Golpe</th>
              <th scope="col" className={`${HEAD} w-28`}>Tipo</th>
              <th scope="col" className={`${HEAD} w-28 max-sm:hidden`}>Categoria</th>
              <th scope="col" className={`${HEAD} w-20 text-right`}>Poder</th>
              <th scope="col" className={`${HEAD} w-24 text-right max-sm:hidden`}>Precisão</th>
              <th scope="col" className={`${HEAD} w-16 text-right max-md:hidden`}>PP</th>
              <th scope="col" className={`${HEAD} w-px text-right`}><span className="sr-only">Quem aprende</span></th>
            </tr>
          </thead>
          <tbody>
            {batch.visible.map((move) => (
              <MoveRow
                key={move.slug}
                move={move}
                open={move.slug === openMove}
                onToggle={onToggleMove}
                onSelectMove={onSelectMove}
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

export default memo(MoveTable);
