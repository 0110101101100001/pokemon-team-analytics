import { memo, useState } from 'react';
import CategoryLabel from './CategoryLabel';
import { MoveEffectRow, MoveEffectToggle } from './MoveEffectRow';
import { LearnersRow, LearnersToggle } from './LearnersToggle';
import PokemonTypeBadge from '../PokemonTypeBadge';
import ShowMoreButton from '../ShowMoreButton';
import { useIncrementalList } from '../../hooks/useIncrementalList';
import { CELL, HEAD, MOVE_NAME_BUTTON, ROW } from './moveTableStyles';
import EmptyState from '../EmptyState';
import { MOVE_FLAG_LABELS, TARGET_LABELS } from '../../utils/moveFilters';
import { moveName } from '../../utils/moveNames';

// Conta as colunas escondidas por CSS também: o painel de quem aprende ocupa a linha inteira.
const COLUMN_COUNT = 12;
// Quase todo golpe tem prioridade 0: o traço deixa à vista só os que agem antes ou depois (leitor de tela ouve o 0).
const formatPriority = (priority) => (priority > 0 ? `+${priority}` : priority < 0 ? `−${-priority}` : (
  <><span aria-hidden="true">–</span><span className="sr-only">0</span></>
));
// Linhas montadas por lote; as seguintes entram conforme a tabela rola.
const BATCH_SIZE = 60;

const learnersPanelId = (move) => `aprendem-${move}`;

const MoveRow = memo(function MoveRow({ move, open, onToggle, onSelectMove, entryByName, onSelectPokemon }) {
  const { slug, type, damageClass, power, accuracy, pp, priority, target, flags, generation } = move;
  const flagText = flags.map((flag) => MOVE_FLAG_LABELS[flag]).join(', ');
  const panelId = learnersPanelId(slug);
  const [effectOpen, setEffectOpen] = useState(false);
  const effectId = `efeito-${slug}`;
  return (
    <>
      <tr className={`${ROW} ${open || effectOpen ? 'bg-olive/10' : ''}`}>
        <td className={CELL}>
          <button type="button" onClick={() => onSelectMove(slug)} className={`${MOVE_NAME_BUTTON} text-left`}>
            {moveName(slug)}
          </button>
        </td>
        <td className={CELL}>{type && <PokemonTypeBadge type={type} />}</td>
        <td className={`${CELL} text-smeargle-textDim max-sm:hidden`}>{damageClass ? <CategoryLabel category={damageClass} /> : '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums`}>{power ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-sm:hidden`}>{accuracy ? `${accuracy}%` : '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-md:hidden`}>{pp ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-md:hidden ${priority ? 'font-semibold' : 'text-smeargle-textDim'}`}>{formatPriority(priority)}</td>
        <td className={`${CELL} text-smeargle-textDim max-lg:hidden`}>{TARGET_LABELS[target] ?? '—'}</td>
        <td className={`${CELL} text-smeargle-textDim max-xl:hidden`}>{flagText || '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-lg:hidden`}>{generation}</td>
        <td className={`${CELL} w-px pr-0 text-right`}>
          <MoveEffectToggle label={moveName(slug)} open={effectOpen} panelId={effectId} onToggle={() => setEffectOpen((value) => !value)} />
        </td>
        <td className={`${CELL} text-right`}>
          <LearnersToggle move={slug} open={open} panelId={panelId} onToggle={() => onToggle(slug)} />
        </td>
      </tr>
      {effectOpen && <MoveEffectRow id={effectId} slug={slug} columns={COLUMN_COUNT} />}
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
 * abre, logo abaixo da linha, quem o aprende.
 * `moves`: [{ slug, type, damageClass, power, accuracy, pp, priority, target, flags, generation }].
 */
function MoveTable({ moves, openMove, onToggleMove, onSelectMove, entryByName, onSelectPokemon, onClearFilters }) {
  const batch = useIncrementalList(moves, BATCH_SIZE);

  if (moves.length === 0) {
    return <EmptyState copy="moves" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  return (
    <>
      {/* Largura toda: prioridade, alvo, marcas e geração entram conforme a tela cresce. */}
      <div className="paper-card table-scroll max-lg:overflow-x-auto">
        <table className="w-full border-collapse font-reading text-sm text-smeargle-text">
          <thead>
            <tr className="border-b border-umber/20 text-left">
              <th scope="col" className={HEAD}>Golpe</th>
              <th scope="col" className={`${HEAD} w-28`}>Tipo</th>
              <th scope="col" className={`${HEAD} w-28 max-sm:hidden`}>Categoria</th>
              <th scope="col" className={`${HEAD} w-20 text-right`}>Poder</th>
              <th scope="col" className={`${HEAD} w-24 text-right max-sm:hidden`}>Precisão</th>
              <th scope="col" className={`${HEAD} w-16 text-right max-md:hidden`}>PP</th>
              <th scope="col" className={`${HEAD} w-20 text-right max-md:hidden`}><abbr title="Prioridade" className="no-underline">Prio.</abbr></th>
              <th scope="col" className={`${HEAD} w-36 max-lg:hidden`}>Alvo</th>
              <th scope="col" className={`${HEAD} w-44 max-xl:hidden`}>Marcas</th>
              <th scope="col" className={`${HEAD} w-16 text-right max-lg:hidden`}><abbr title="Geração" className="no-underline">Ger.</abbr></th>
              <th scope="col" className={`${HEAD} w-px pr-0 text-right`}>Efeito</th>
              <th scope="col" className={`${HEAD} w-px text-right`}>Pokémon</th>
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
