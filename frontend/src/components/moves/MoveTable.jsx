import { memo, useEffect, useState } from 'react';
import EffectTranslationToggle from '../EffectTranslationToggle';
import { useEffectTranslation } from '../../hooks/useEffectTranslation';
import { fetchStaticJson } from '../../services/staticData';
import CategoryLabel from './CategoryLabel';
import { MoveEffectRow, MoveEffectToggle } from './MoveEffectRow';
import { LearnersRow } from './LearnersToggle';
import PokemonTypeBadge from '../PokemonTypeBadge';
import ShowMoreButton from '../ShowMoreButton';
import { useIncrementalList } from '../../hooks/useIncrementalList';
import { CELL, CLICKABLE_ROW, HEAD, ROW, ROW_NAME_BUTTON, rowClick } from './moveTableStyles';
import EmptyState from '../EmptyState';
import { MOVE_FLAG_LABELS, TARGET_LABELS } from '../../utils/moveFilters';
import { moveName } from '../../utils/moveNames';

// Conta as colunas escondidas por CSS também: o efeito e quem aprende ocupam a linha inteira.
const COLUMN_COUNT = 11;
// Quase todo golpe tem prioridade 0: o traço deixa à vista só os que agem antes ou depois (leitor de tela ouve o 0).
const formatPriority = (priority) => (priority > 0 ? `+${priority}` : priority < 0 ? `−${-priority}` : (
  <><span aria-hidden="true">–</span><span className="sr-only">0</span></>
));
// Linhas montadas por lote; as seguintes entram conforme a tabela rola.
const BATCH_SIZE = 60;

const learnersPanelId = (move) => `aprendem-${move}`;

/**
 * Descrição dos jogos de cada golpe ({ slug: texto em inglês }, public/data/move-descriptions.json, gerado por
 * scripts/build-move-descriptions.mjs), baixada uma vez para a coluna Descrição.
 */
function useMoveDescriptions() {
  const [descriptions, setDescriptions] = useState(null);
  useEffect(() => {
    let active = true;
    fetchStaticJson('move-descriptions.json')
      .then((data) => active && data && setDescriptions(data))
      .catch((error) => console.warn('Descrições dos golpes indisponíveis:', error));
    return () => { active = false; };
  }, []);
  return descriptions;
}

const MoveRow = memo(function MoveRow({ move, description, open, onToggle, onSelectMove, entryByName, onSelectPokemon }) {
  const { slug, type, damageClass, power, accuracy, pp, priority, target, flags, generation } = move;
  const flagText = flags.map((flag) => MOVE_FLAG_LABELS[flag]).join(', ');
  const panelId = learnersPanelId(slug);
  const effectId = `efeito-${slug}`;
  return (
    <>
      <tr onClick={rowClick(() => onSelectMove(slug))} className={`${ROW} ${CLICKABLE_ROW} ${open ? 'bg-olive/10' : ''}`}>
        <td className={`${CELL} whitespace-nowrap`}>
          <button type="button" onClick={() => onSelectMove(slug)} className={ROW_NAME_BUTTON}>
            {moveName(slug)}
          </button>
        </td>
        {/* Ocupa a sobra da linha (w-full) e corta com reticências; o texto inteiro fica no title. */}
        <td lang={description?.lang} className={`${CELL} w-full max-w-0 text-smeargle-textDim max-lg:hidden`}>
          <span className="block truncate" title={description?.text}>{description?.text ?? ''}</span>
        </td>
        <td className={CELL}>{type && <PokemonTypeBadge type={type} />}</td>
        <td className={`${CELL} text-smeargle-textDim max-sm:hidden`}>{damageClass ? <CategoryLabel category={damageClass} iconOnly /> : '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums`}>{power ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-sm:hidden`}>{accuracy ? `${accuracy}%` : '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-md:hidden`}>{pp ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-md:hidden ${priority ? 'font-semibold' : 'text-smeargle-textDim'}`}>{formatPriority(priority)}</td>
        <td className={`${CELL} whitespace-nowrap text-smeargle-textDim max-lg:hidden`}>{TARGET_LABELS[target] ?? '—'}</td>
        <td className={`${CELL} text-right font-mono tabular-nums max-lg:hidden`}>{generation}</td>
        <td className={`${CELL} w-px text-right`}>
          <MoveEffectToggle label={moveName(slug)} open={open} panelId={effectId} onToggle={() => onToggle(slug)} />
        </td>
      </tr>
      {open && <MoveEffectRow id={effectId} slug={slug} columns={COLUMN_COUNT} flags={flagText} />}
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
 * Todos os golpes, no desenho da tabela de TMs. O nome abre os detalhes do golpe e a seta no fim da linha abre, logo
 * abaixo, o efeito, as marcas e quem o aprende.
 * `moves`: [{ slug, type, damageClass, power, accuracy, pp, priority, target, flags, generation }].
 */
function MoveTable({ moves, openMove, onToggleMove, onSelectMove, entryByName, onSelectPokemon, onClearFilters }) {
  const batch = useIncrementalList(moves, BATCH_SIZE);
  const descriptions = useMoveDescriptions();
  // Com a tradução ligada, a descrição traduzida por IA entra no lugar do inglês.
  const translation = useEffectTranslation('move', 'flavor');
  const descriptionOf = (slug) => {
    const translated = translation.translate(slug);
    if (translated) return translated;
    const text = descriptions?.[slug.startsWith('hidden-power-') ? 'hidden-power' : slug];
    return text ? { text, lang: 'en' } : null;
  };

  if (moves.length === 0) {
    return <EmptyState copy="moves" action={onClearFilters && { onClick: onClearFilters }} />;
  }

  return (
    <>
      {/* Largura toda: prioridade, alvo e geração entram conforme a tela cresce. As marcas ficam no detalhe da linha. */}
      <div className="paper-card table-scroll max-lg:overflow-x-auto">
        <table className="w-full border-collapse font-reading text-sm text-smeargle-text">
          <thead>
            <tr className="border-b border-umber/20 text-left">
              <th scope="col" className={HEAD}>Golpe</th>
              <th scope="col" className={`${HEAD} max-lg:hidden`}>
                Descrição <EffectTranslationToggle on={translation.on && translation.ready} onToggle={translation.toggle} className="ml-1" />
              </th>
              <th scope="col" className={`${HEAD} w-28`}>Tipo</th>
              <th scope="col" className={`${HEAD} w-16 max-sm:hidden`}><abbr title="Categoria" className="no-underline">Cat.</abbr></th>
              <th scope="col" className={`${HEAD} w-20 text-right`}>Poder</th>
              <th scope="col" className={`${HEAD} w-24 text-right max-sm:hidden`}>Precisão</th>
              <th scope="col" className={`${HEAD} w-16 text-right max-md:hidden`}>PP</th>
              <th scope="col" className={`${HEAD} w-20 text-right max-md:hidden`}><abbr title="Prioridade" className="no-underline">Prio.</abbr></th>
              <th scope="col" className={`${HEAD} max-lg:hidden`}>Alvo</th>
              <th scope="col" className={`${HEAD} w-16 text-right max-lg:hidden`}><abbr title="Geração" className="no-underline">Ger.</abbr></th>
              <th scope="col" className={`${HEAD} w-px text-right`}><span className="sr-only">Efeito e quem aprende</span></th>
            </tr>
          </thead>
          <tbody>
            {batch.visible.map((move) => (
              <MoveRow
                key={move.slug}
                move={move}
                description={descriptionOf(move.slug)}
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
