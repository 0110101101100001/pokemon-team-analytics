import { memo, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import BrushLoader from '../BrushLoader';
import PokemonTypeBadge from '../PokemonTypeBadge';
import { thumbnailSpriteUrl } from '../../services/api';
import { formatSlug } from '../../utils/filters';
import { useTeamBuilderScore } from '../../hooks/useTeamBuilderScore';
import { useTeamModel } from '../../hooks/useTeamModel';
import { useTypeNames } from '../../i18n/typeLanguage';
import { useAppActions } from '../builds/appActions';
import { formatPercent } from '../../utils/formatPercent';

const SUGGESTION_LIMIT = 8;
// O servidor gratuito dorme: passado este tempo, a tela explica a demora.
const SLOW_AFTER_MS = 5000;

const NOTE = 'font-reading text-sm text-ink-soft';
const LINK = 'cursor-pointer font-semibold text-sepia underline underline-offset-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/** Motivos de uma sugestão em uma linha curta. */
function describeReasons({ patched = [], newCoverage = [], countered = [], newTypes = [], usage, partners = [], answers = [], core }, typeLabel) {
  const listTypes = (types) => types.map(typeLabel).join(', ');
  const parts = [];
  if (usage != null) parts.push(`${formatPercent(usage)} de uso`);
  if (partners.length) parts.push(`par de ${partners.join(', ')}`);
  if (core) parts.push(`mesmo núcleo de ${core}`);
  if (answers.length) parts.push(`segura ${answers.join(', ')}`);
  if (patched.length) parts.push(`cobre ${listTypes(patched)}`);
  if (newCoverage.length) parts.push(`bate em ${listTypes(newCoverage)}`);
  if (countered.length) parts.push(`responde a ${listTypes(countered)}`);
  if (newTypes.length) parts.push(`traz ${listTypes(newTypes)}`);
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
          {detail && <span className="mt-0.5 block font-serif text-xs text-smeargle-textDim/80 sm:truncate">{detail}</span>}
        </span>
        <span className="shrink-0 rounded-sm bg-umber px-2 py-0.5 font-mono text-sm tabular-nums text-paper">{score}</span>
        <Plus className="h-4 w-4 shrink-0 text-umber/60" aria-hidden="true" />
      </button>
    </li>
  );
});

function SuggestionList({ suggestions, onAdd }) {
  const { typeLabel } = useTypeNames();
  return (
    <ul className="space-y-1.5">
      {suggestions.map(({ pokemon, score, reasons }) => (
        <SuggestionRow key={pokemon.id} pokemon={pokemon} score={score} detail={describeReasons(reasons, typeLabel)} onAdd={onAdd} />
      ))}
    </ul>
  );
}

function ModelLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <BrushLoader
      label={slow ? 'O servidor estava dormindo. A primeira resposta leva até 1 minuto.' : 'Consultando o modelo...'}
      className="py-4 text-center"
    />
  );
}

/** Sugestões do modelo do backend, buscadas só quando a pessoa pede. */
function ModelSuggestions({ team, pool, onAdd, tier, champions, metaLabel }) {
  const { session, openLogin } = useAppActions();
  const { status, suggestions, error, ask } = useTeamModel(team, pool, { tier, champions });

  let content;
  if (!session) {
    content = (
      <p className={NOTE}>
        <button type="button" onClick={openLogin} className={LINK}>Entre na sua conta</button>
        {' '}para ver as sugestões do modelo.
      </p>
    );
  } else if (status === 'noUsage') {
    content = <p className={NOTE}>A Smogon ainda não publicou o uso {metaLabel}.</p>;
  } else if (status === 'noNames') {
    content = <p className={NOTE}>Ninguém do time aparece nos dados de uso {metaLabel}.</p>;
  } else if (status === 'loading') {
    content = <ModelLoading />;
  } else if (status === 'error') {
    content = (
      <p role="alert" className={NOTE}>
        {error} <button type="button" onClick={ask} className={LINK}>Tentar de novo</button>
      </p>
    );
  } else if (status === 'ready') {
    content = suggestions.length
      ? <SuggestionList suggestions={suggestions} onAdd={onAdd} />
      : <p className={NOTE}>O modelo não encontrou ninguém para este time.</p>;
  } else {
    content = (
      <button type="button" onClick={ask} disabled={status === 'waiting'} className="btn-outline !min-h-9 !px-3 !py-1 text-sm">
        Ver sugestões do modelo
      </button>
    );
  }

  return (
    <section aria-labelledby="team-model-title" className="space-y-2 border-t border-umber/15 pt-3">
      <h3 id="team-model-title" className="font-serif text-base font-bold text-ink">Pelo modelo de afinidade</h3>
      <p className="font-reading text-xs text-ink-soft">
        Quem costuma jogar com os mesmos parceiros que o seu time, pelos times reais {metaLabel}.
      </p>
      {content}
    </section>
  );
}

/**
 * Sugestões pontuadas para completar o time. Só é montado com a aba aberta: é aí que os dados de uso são buscados.
 * `tier`: o tier da Smogon ou, com `champions`, o ID do formato (mesma tabela de uso); `metaLabel` o nomeia no texto.
 */
function TeamSuggestions({ team, pool, onAdd, tier = 'gen9ou', champions = false, metaLabel = 'do OU' }) {
  const suggestions = useTeamBuilderScore(team, pool, { limit: SUGGESTION_LIMIT, tier });

  return (
    <div className="space-y-3">
      <p className="font-reading text-xs text-smeargle-textDim/90">
        Qual é o próximo Pokémon? As melhores escolhas para a vaga seguinte, pelo time como ele está agora e pelo meta {metaLabel}.
        {!champions && ' Para montar o time inteiro de uma vez, com estilo e teste contra o meta, use a aba esboço.'}
      </p>
      <SuggestionList suggestions={suggestions} onAdd={onAdd} />
      <ModelSuggestions team={team} pool={pool} onAdd={onAdd} tier={tier} champions={champions} metaLabel={metaLabel} />
    </div>
  );
}

export default memo(TeamSuggestions);
