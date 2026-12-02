import { memo, useCallback, useState } from 'react';
import PokemonTypeBadge from './PokemonTypeBadge';
import MoveAbilityModal from './MoveAbilityModal';
import { itemSpriteUrl, thumbnailSpriteUrl } from '../services/api';
import { formatSlug } from '../utils/filters';
import { MEGA_STAT_KEYS, megaDebutLabel } from '../utils/megas';
import { STAT_LABELS } from '../utils/stats';
import EmptyState from './EmptyState';

const LABEL = 'block text-xs font-semibold text-umber';
const LINK = 'cursor-pointer rounded-sm text-left font-semibold underline-offset-4 transition-colors hover:text-olive-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

const signed = (value) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0');
const diffTone = (value) => (value > 0 ? 'text-good' : value < 0 ? 'text-danger' : 'text-umber');

// Megas novas podem ainda não ter sprite no repositório da PokéAPI: aí entra o da forma base.
function MegaSprite({ id, baseId }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={thumbnailSpriteUrl(failed ? baseId : id)}
      alt=""
      width={64}
      height={64}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-16 w-16 shrink-0 object-contain [image-rendering:pixelated]"
    />
  );
}

function StatDiffs({ mega }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-xs font-semibold text-umber">
          <th className="pb-1 text-left font-semibold">Atributo</th>
          <th className="pb-1 text-right font-semibold">Base</th>
          <th className="pb-1 text-right font-semibold">Mega</th>
          <th className="pb-1 text-right font-semibold">Dif.</th>
        </tr>
      </thead>
      <tbody className="font-mono tabular-nums">
        {MEGA_STAT_KEYS.map((key, index) => (
          <tr key={key}>
            <td className="py-0.5 font-reading font-semibold text-ink">{STAT_LABELS[key]}</td>
            <td className="py-0.5 text-right text-ink-soft">{mega.baseStats[index] ?? '—'}</td>
            <td className="py-0.5 text-right font-bold text-ink">{mega.stats[index] ?? '—'}</td>
            <td className={`py-0.5 text-right font-bold ${diffTone(mega.diffs[index])}`}>{signed(mega.diffs[index])}</td>
          </tr>
        ))}
        <tr className="border-t border-ink/15">
          <td className="pt-1 font-reading font-bold text-ink">Total</td>
          <td className="pt-1 text-right text-ink-soft">{mega.baseTotal}</td>
          <td className="pt-1 text-right font-bold text-ink">{mega.total}</td>
          <td className={`pt-1 text-right font-bold ${diffTone(mega.total - mega.baseTotal)}`}>{signed(mega.total - mega.baseTotal)}</td>
        </tr>
      </tbody>
    </table>
  );
}

function MegaCard({ mega, baseEntry, onSelectPokemon, onSelectItem, onSelectAbility }) {
  return (
    <li className="paper-card flex flex-col gap-3 p-4">
      <header className="flex items-center gap-3">
        {/* A Mega tem entrada própria na Pokédex: o sprite e o nome abrem a ficha dela. */}
        <button
          type="button"
          onClick={() => onSelectPokemon(mega.name)}
          aria-label={`Abrir a ficha de ${formatSlug(mega.name)}`}
          className="shrink-0 cursor-pointer rounded-sm transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
        >
          <MegaSprite id={mega.id} baseId={mega.baseId} />
        </button>
        <div className="min-w-0">
          <h3 className="truncate font-serif text-lg font-black tracking-tight text-ink" title={formatSlug(mega.name)}>
            <button type="button" onClick={() => onSelectPokemon(mega.name)} className={`${LINK} max-w-full truncate`}>
              {formatSlug(mega.name)}
            </button>
          </h3>
          {baseEntry ? (
            <button type="button" onClick={() => onSelectPokemon(baseEntry.name)} className={`${LINK} text-xs text-ink-soft`}>
              de {formatSlug(mega.base)}
            </button>
          ) : (
            <span className="text-xs text-ink-soft">de {formatSlug(mega.base)}</span>
          )}
          <span className="mt-0.5 block text-xs italic text-umber">{megaDebutLabel(mega.generation) ?? `${mega.generation}ª geração`}</span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className={LABEL}>{mega.isPrimal ? 'Orbe' : 'Pedra'}</span>
          {mega.stone ? (
            <button type="button" onClick={() => onSelectItem(mega.stone)} className={`${LINK} inline-flex items-center gap-1 text-xs text-ink`}>
              <img src={itemSpriteUrl(mega.stone)} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 [image-rendering:pixelated]" />
              {formatSlug(mega.stone)}
            </button>
          ) : (
            <span className="text-xs font-semibold text-ink">Sem pedra: Dragon Ascent</span>
          )}
        </div>
        <div>
          <span className={LABEL}>Habilidade</span>
          {mega.ability ? (
            <button type="button" onClick={() => onSelectAbility(mega.ability)} className={`${LINK} text-xs text-ink`}>
              {formatSlug(mega.ability)}
            </button>
          ) : (
            <span className="text-xs italic text-ink-soft">ainda sem dados</span>
          )}
        </div>
      </div>

      <div>
        <span className={LABEL}>Tipos</span>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {mega.typesChanged && (
            <>
              {mega.baseTypes.map((type) => <PokemonTypeBadge key={`base-${type}`} type={type} className="opacity-60" />)}
              <span aria-label="viram" className="text-xs text-umber">→</span>
            </>
          )}
          {mega.types.map((type) => <PokemonTypeBadge key={type} type={type} />)}
        </div>
      </div>

      <StatDiffs mega={mega} />
    </li>
  );
}

/**
 * Grade das Megas e Primais (botão Megas e Primais dos filtros avançados da Pokédex): pedra, habilidade, tipos e quanto muda cada atributo em relação
 * à forma base. A Mega e a forma base abrem as fichas; a pedra e a habilidade, o detalhe aqui mesmo.
 */
function MegaGrid({ megas, resolveBase, onSelectPokemon, onClearFilters }) {
  // { kind: 'item' | 'ability', name }
  const [detail, setDetail] = useState(null);
  const selectItem = useCallback((name) => setDetail({ kind: 'item', name }), []);
  const selectAbility = useCallback((name) => setDetail({ kind: 'ability', name }), []);
  const closeDetail = useCallback(() => setDetail(null), []);

  if (megas.length === 0) {
    return <EmptyState copy="megas" action={onClearFilters && { onClick: onClearFilters }} />;
  }
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {megas.map((mega) => (
          <MegaCard
            key={mega.name}
            mega={mega}
            baseEntry={resolveBase(mega.base)}
            onSelectPokemon={onSelectPokemon}
            onSelectItem={selectItem}
            onSelectAbility={selectAbility}
          />
        ))}
      </ul>
      {detail && <MoveAbilityModal kind={detail.kind} name={detail.name} onClose={closeDetail} />}
    </>
  );
}

export default memo(MegaGrid);
