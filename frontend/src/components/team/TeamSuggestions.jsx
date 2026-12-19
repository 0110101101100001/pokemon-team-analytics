import { memo } from 'react';
import { Plus } from 'lucide-react';
import PokemonTypeBadge from '../PokemonTypeBadge';
import { thumbnailSpriteUrl } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { capitalize } from '../../utils/typeColors';
import { useTeamBuilderScore } from '../../hooks/useTeamBuilderScore';
import { formatPercent } from '../../utils/formatPercent';

const SUGGESTION_LIMIT = 8;

const listTypes = (types) => types.map(capitalize).join(', ');

/** Motivos de uma sugestão em uma linha curta (também usado pelo esboço). */
export function describeReasons({ patched, newCoverage, countered, usage, partners = [], answers = [], core }) {
  const parts = [];
  if (usage != null) parts.push(`${formatPercent(usage)} de uso`);
  if (partners.length) parts.push(`par de ${partners.join(', ')}`);
  if (core) parts.push(`mesmo núcleo de ${core}`);
  if (answers.length) parts.push(`segura ${answers.join(', ')}`);
  if (patched.length) parts.push(`cobre ${listTypes(patched)}`);
  if (newCoverage.length) parts.push(`bate em ${listTypes(newCoverage)}`);
  if (countered.length) parts.push(`responde a ${listTypes(countered)}`);
  return parts.join(' · ');
}

const SuggestionRow = memo(function SuggestionRow({ pokemon, score, detail, onAdd }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onAdd(pokemon)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-umber/15 bg-paper/70 px-3 py-2 text-left transition-colors hover:border-smeargle-olive hover:bg-smeargle-olive/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
      >
        <img src={thumbnailSpriteUrl(pokemon.id)} alt="" width={40} height={40} loading="lazy" decoding="async" className="h-10 w-10 shrink-0 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-reading text-sm font-semibold text-smeargle-text">{formatSlug(pokemon.name)}</span>
            {pokemon.types.map((type) => <PokemonTypeBadge key={type} type={type} className="!px-1.5 !text-xs" />)}
          </span>
          {detail && <span className="mt-0.5 block truncate font-serif text-xs text-smeargle-textDim/80">{detail}</span>}
        </span>
        <span className="shrink-0 rounded-sm bg-umber px-2 py-0.5 font-mono text-sm tabular-nums text-paper">{score}</span>
        <Plus className="h-4 w-4 shrink-0 text-umber/60" aria-hidden="true" />
      </button>
    </li>
  );
});

/**
 * Sugestões pontuadas para completar o time. Só é montado com a aba aberta: é aí que os dados de uso são buscados.
 * `tier`: o tier da Smogon ou o ID do formato do Champions (mesma tabela de uso); `metaLabel` o nomeia no texto.
 */
function TeamSuggestions({ team, pool, onAdd, tier = 'gen9ou', metaLabel = 'do OU', sketchHint = true }) {
  const suggestions = useTeamBuilderScore(team, pool, { limit: SUGGESTION_LIMIT, tier });

  return (
    <div className="space-y-3">
      <p className="font-reading text-xs text-smeargle-textDim/90">
        Qual é o próximo Pokémon? As melhores escolhas para a vaga seguinte, pelo time como ele está agora e pelo meta {metaLabel}.
        {sketchHint && ' Para montar o time inteiro de uma vez, com estilo e teste contra o meta, use a aba esboço.'}
      </p>
      <ul className="space-y-1.5">
        {suggestions.map(({ pokemon, score, reasons }) => (
          <SuggestionRow key={pokemon.id} pokemon={pokemon} score={score} detail={describeReasons(reasons)} onAdd={onAdd} />
        ))}
      </ul>
    </div>
  );
}

export default memo(TeamSuggestions);
