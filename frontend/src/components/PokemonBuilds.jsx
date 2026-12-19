import { memo, useCallback, useEffect, useState } from 'react';
import { Check, ClipboardCopy, Loader2, Package, TriangleAlert } from 'lucide-react';
import PokemonTypeBadge from './PokemonTypeBadge';
import { itemSpriteUrl } from '../services/api';
import { fetchSmogonSets, toShowdownText } from '../utils/smogonSets';
import { formatEvSpread, formatStatLine } from '../i18n/labels';
import { usePreferences } from '../preferences/usePreferences';
import { FORMAT_BUILD_TIERS, FORMATS } from '../preferences/preferences';
import SaveBuildButton from './builds/SaveBuildButton';
import { parseShowdown } from '../utils/builds';
import { MOVE_NAME_BUTTON } from './moves/moveTableStyles';
import { searchKey } from '../utils/textMatch';
import TeraIcon from './types/TeraIcon';

const FIELD = 'h-9 cursor-pointer rounded-sm border-[1.5px] border-ink bg-paper px-3 font-reading text-sm font-medium text-ink';
const LINK = `${MOVE_NAME_BUTTON} text-left text-ink`;
const COPY_FEEDBACK_MS = 1800;

/** Alternativas de um campo separadas por "/"; cada uma abre o modal de detalhes se `onSelect` existir. */
function Options({ values, onSelect, render = (value) => value }) {
  return values.map((value, index) => (
    <span key={typeof value === 'string' ? value : index} className="inline-flex items-center gap-1">
      {index > 0 && <span className="text-umber/70" aria-hidden="true">/</span>}
      {onSelect ? (
        <button type="button" onClick={() => onSelect(value)} className={LINK}>{render(value)}</button>
      ) : (
        <span className="font-semibold text-ink">{render(value)}</span>
      )}
    </span>
  ));
}

function ItemIcon({ name }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Package className="h-4 w-4 shrink-0 text-umber" aria-hidden="true" />;
  return (
    <img
      src={itemSpriteUrl(name)}
      alt=""
      width={24}
      height={24}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-6 w-6 shrink-0 object-contain [image-rendering:pixelated]"
    />
  );
}

function Field({ label, children }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <dt className="w-20 shrink-0 text-xs font-semibold text-umber">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">{children}</dd>
    </div>
  );
}

/** Uma build pronta. `toText` gera o texto do Showdown (o Champions acrescenta o nível 50); `subtitle` vai sob o nome. */
export const BuildCard = memo(function BuildCard({
  pokemonName, set, subtitle, toText = toShowdownText, spreadLabel = 'EVs', renderSpread = formatEvSpread,
  onOpenItem, onOpenAbility, onOpenMove,
}) {
  const [copyState, setCopyState] = useState('idle');

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(toText(pokemonName, set));
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    setTimeout(() => setCopyState('idle'), COPY_FEEDBACK_MS);
  }, [pokemonName, set, toText]);

  const CopyIcon = copyState === 'copied' ? Check : copyState === 'failed' ? TriangleAlert : ClipboardCopy;
  // A build salva fica com a primeira opção de cada campo, a mesma que o botão Showdown copia.
  const getBuild = useCallback(() => parseShowdown(toText(pokemonName, set))[0]?.build ?? null, [pokemonName, set, toText]);

  return (
    <article className="flex flex-col gap-3 rounded-md border border-ink/10 bg-paper/80 p-3.5">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="break-words font-serif text-base font-black leading-tight text-ink">{set.name}</h4>
          {subtitle && <p className="mt-0.5 text-xs text-umber">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          title="Copiar no formato do Pokémon Showdown"
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-ink/20 bg-paper px-2.5 text-xs font-bold text-umber transition-colors hover:border-olive/70 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span aria-live="polite">
            {copyState === 'copied' ? 'Copiado' : copyState === 'failed' ? 'Falhou' : 'Showdown'}
          </span>
        </button>
      </header>

      <dl className="space-y-1.5">
        {set.items.length > 0 && (
          <Field label="Item">
            <ItemIcon name={set.items[0]} />
            <Options values={set.items} onSelect={onOpenItem} />
          </Field>
        )}
        {set.abilities.length > 0 && (
          <Field label="Habilidade"><Options values={set.abilities} onSelect={onOpenAbility} /></Field>
        )}
        {set.natures.length > 0 && <Field label="Natureza"><Options values={set.natures} /></Field>}
        {set.evs.length > 0 && (
          <Field label={spreadLabel}><Options values={set.evs} render={renderSpread} /></Field>
        )}
        {set.ivs.length > 0 && (
          <Field label="IVs"><Options values={set.ivs} render={formatStatLine} /></Field>
        )}
        {set.teraTypes.length > 0 && (
          <Field label="Tera">
            {set.teraTypes.map((type) => (
              <span key={type} className="inline-flex items-center gap-1">
                <TeraIcon type={type} className="h-5 w-5" />
                <PokemonTypeBadge type={type.toLowerCase()} />
              </span>
            ))}
          </Field>
        )}
      </dl>

      <ol className="space-y-1 rounded-md bg-page/70 p-2.5 text-xs">
        {set.moves.map((slot, index) => (
          <li key={slot.join('|')} className="flex items-baseline gap-2">
            <span className="w-3 shrink-0 text-right font-mono text-xs text-umber">{index + 1}</span>
            <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <Options values={slot} onSelect={onOpenMove} />
            </span>
          </li>
        ))}
      </ol>

      <div className="flex justify-end">
        <SaveBuildButton getBuild={getBuild} />
      </div>
    </article>
  );
});

/**
 * Builds recomendadas pela Smogon para a variedade aberta, por formato.
 * `variety`: { name, species, isForm }, como em `resolveSmogonName`.
 */
function PokemonBuilds({ variety, pokemonLabel, onOpenItem, onOpenAbility, onOpenMove }) {
  const [state, setState] = useState({ status: 'loading', data: null });
  const [tier, setTier] = useState(null);
  const { values: preferences } = usePreferences();
  const { name, species, isForm } = variety;

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', data: null });
    setTier(null);
    fetchSmogonSets({ name, species, isForm })
      .then((data) => active && setState({ status: 'ready', data }))
      .catch(() => active && setState({ status: 'error', data: null }));
    return () => { active = false; };
  }, [name, species, isForm]);

  if (state.status === 'loading') {
    return (
      <p className="flex items-center justify-center gap-2 py-8 text-xs font-medium text-umber">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Carregando as builds...
      </p>
    );
  }
  if (state.status === 'error') {
    return <p className="py-8 text-center text-xs text-vermilion-deep">Não foi possível carregar as builds.</p>;
  }

  const { smogonName, tiers } = state.data;
  if (tiers.length === 0) {
    return (
      <p className="rounded-md border border-ink/10 bg-paper/80 p-4 text-center text-xs text-umber">
        {isForm
          ? `A Smogon não tem builds para ${pokemonLabel}. As da forma base não valem para esta forma.`
          : `A Smogon não tem builds de Geração 9 para ${pokemonLabel}.`}
      </p>
    );
  }

  // Sem escolha na ficha, abre no formato preferido da conta (Configurações → Preferências), se houver builds nele.
  const preferred = FORMAT_BUILD_TIERS[preferences.default_format]
    ?.map((key) => tiers.find((entry) => entry.tier === key))
    .find(Boolean);
  const current = tiers.find((entry) => entry.tier === tier) ?? preferred ?? tiers[0];
  // O formato preferido da conta não tem builds para ele: diz qual está aparecendo no lugar.
  const preferredLabel = FORMATS.find((option) => option.value === preferences.default_format)?.label;
  const missingPreferred = !tier && !preferred && preferredLabel;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs font-bold text-umber">
          Formato
          <select value={current.tier} onChange={(e) => setTier(e.target.value)} className={FIELD}>
            {tiers.map((entry) => (
              <option key={entry.tier} value={entry.tier}>{entry.label} ({entry.sets.length})</option>
            ))}
          </select>
        </label>
        {/* A ficha já tem o nome: o da Smogon só aparece quando é outro (uma forma lida pela base, por exemplo). */}
        {searchKey(smogonName) !== searchKey(pokemonLabel) && (
          <span className="text-xs text-umber">
            Builds de <strong className="text-ink">{smogonName}</strong>
          </span>
        )}
      </div>

      {missingPreferred && (
        <p role="status" className="font-reading text-sm text-ink-soft">
          Sem builds em {preferredLabel}; mostrando {current.label}.
        </p>
      )}

      {/* Colunas de pelo menos 22rem: uma build sozinha ocupa a largura toda. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-3">
        {current.sets.map((set) => (
          <BuildCard
            key={set.name}
            pokemonName={smogonName}
            set={set}
            onOpenItem={onOpenItem}
            onOpenAbility={onOpenAbility}
            onOpenMove={onOpenMove}
          />
        ))}
      </div>

      <p className="text-xs text-umber/85">
        Opções separadas por “/” são alternativas para o mesmo campo. O botão Showdown copia a primeira de cada.
      </p>
    </div>
  );
}

export default memo(PokemonBuilds);
