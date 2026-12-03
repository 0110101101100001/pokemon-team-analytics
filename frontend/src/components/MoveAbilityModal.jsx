import { memo, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, ChevronDown, Loader2, Package, Sparkles, Swords, TriangleAlert, X } from 'lucide-react';
import PokemonTypeBadge from './PokemonTypeBadge';
import { fetchAbilityInfo, fetchItemInfo, fetchMoveInfo, thumbnailSpriteUrl, toPokeApiSlug } from '../services/api';
import { formatSlug } from '../utils/filters';
import { evolutionConditionLabel } from '../utils/itemData';
import { RARITY_STYLES } from '../utils/encounters';
import { MOVE_GAMES } from '../utils/moveGames';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { useEffectTranslation } from '../hooks/useEffectTranslation';
import EffectTranslationToggle from './EffectTranslationToggle';

const KINDS = {
  move: { label: 'Golpe', icon: Swords, load: fetchMoveInfo },
  ability: { label: 'Habilidade', icon: Sparkles, load: fetchAbilityInfo },
  item: { label: 'Item', icon: Package, load: fetchItemInfo },
};

const DAMAGE_CLASS_LABELS = { physical: 'Físico', special: 'Especial', status: 'Status' };

const TARGET_LABELS = {
  'selected-pokemon': 'Um alvo à escolha',
  'selected-pokemon-me-first': 'Um alvo à escolha',
  'random-opponent': 'Um oponente aleatório',
  'all-opponents': 'Todos os oponentes',
  'all-other-pokemon': 'Todos os outros em campo',
  'all-pokemon': 'Todos em campo',
  'all-allies': 'Todos os aliados',
  ally: 'Um aliado',
  user: 'O próprio usuário',
  'user-or-ally': 'Usuário ou aliado',
  'user-and-allies': 'Usuário e aliados',
  'users-field': 'Lado do usuário',
  'opponents-field': 'Lado do oponente',
  'entire-field': 'Campo inteiro',
  'specific-move': 'Golpe específico',
  'fainting-pokemon': 'Pokémon desmaiado',
};

const generationLabel = (name) => (name ? `Geração ${name.split('-')[1]?.toUpperCase() ?? '?'}` : null);

const ATTRIBUTES = {
  move: (info) => [
    ['Tipo', info.type && <PokemonTypeBadge type={info.type} />],
    ['Categoria', DAMAGE_CLASS_LABELS[info.damageClass] ?? (info.damageClass && formatSlug(info.damageClass))],
    ['Poder', info.power ?? '—'],
    ['Precisão', info.accuracy ? `${info.accuracy}%` : '—'],
    ['PP', info.pp ?? '—'],
    ['Prioridade', info.priority ? (info.priority > 0 ? `+${info.priority}` : `${info.priority}`) : null],
    ['Chance de efeito', info.effectChance ? `${info.effectChance}%` : null],
    ['Alvo', TARGET_LABELS[info.target] ?? (info.target && formatSlug(info.target))],
    ['Introduzido na', generationLabel(info.generation)],
  ],
  ability: (info) => [
    ['Introduzida na', generationLabel(info.generation)],
    ['Pokémon com ela', info.pokemonCount || null],
  ],
  item: (info) => [
    ['Categoria', info.category && formatSlug(info.category)],
    ['Fling', info.flingPower && (
      <>
        Poder {info.flingPower}
        {info.flingEffect && (
          <span className="block font-reading text-xs font-normal text-ink-soft">{FLING_EFFECTS[info.flingEffect] ?? formatSlug(info.flingEffect)}</span>
        )}
      </>
    )],
  ],
};


// O que acontece com o alvo quando o item é arremessado com Fling.
const FLING_EFFECTS = {
  'badly-poison': 'Envenena gravemente o alvo',
  burn: 'Queima o alvo',
  'berry-effect': 'O alvo recebe o efeito da Berry',
  'herb-effect': 'O alvo recebe o efeito da erva',
  paralyze: 'Paralisa o alvo',
  poison: 'Envenena o alvo',
  flinch: 'Faz o alvo recuar',
};

// Atributos do item na PokéAPI que viram etiqueta; os outros (holdable, countable, underground...) ficam de fora.
const ITEM_ATTRIBUTES = {
  consumable: 'Consumível',
  'usable-in-battle': 'Usável em batalha',
  'usable-overworld': 'Usável fora de batalha',
};

/** Etiquetas curtas com o que se pode fazer com o item. */
function ItemAttributes({ attributes }) {
  const shown = (attributes ?? []).filter((name) => ITEM_ATTRIBUTES[name]);
  if (shown.length === 0) return null;
  return (
    <ul aria-label="Atributos do item" className="flex flex-wrap gap-1.5">
      {shown.map((name) => (
        <li key={name} className="rounded-sm border-[1.5px] border-ink/50 bg-paper-2 px-2 py-0.5 font-reading text-xs font-semibold text-ink">
          {ITEM_ATTRIBUTES[name]}
        </li>
      ))}
    </ul>
  );
}

/** Um jogo do "Onde encontrar" do item: fechado mostra o nome e quantos Pokémon; aberto, quem segura e a chance. */
function HeldByGame({ group, open, onToggle, onSelect }) {
  const panelId = useId();
  const count = group.holders.length;
  return (
    <li className="overflow-hidden rounded-sm border-[1.5px] border-ink/70 bg-paper-2">
      <button
        type="button"
        onClick={() => onToggle(group.key)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text"
      >
        <span className="font-reading text-sm font-semibold text-ink">{group.label}</span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="font-reading text-xs text-ink-soft">{count} Pokémon</span>
          <ChevronDown className={`h-4 w-4 text-ink-soft transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
      </button>
      {open && (
        <ul id={panelId} className="grid grid-cols-1 gap-1.5 border-t border-ink/15 p-2 sm:grid-cols-2">
          {group.holders.map(({ name, id, chance, rarity, exclusiveTo }) => {
            const content = (
              <>
              <img src={thumbnailSpriteUrl(id)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-reading text-sm font-semibold text-ink">{formatSlug(name)}</span>
                {exclusiveTo && <span className="block font-reading text-xs text-ink-soft">Só em {exclusiveTo.join(', ')}</span>}
              </span>
              <span className={`shrink-0 rounded-sketch border px-1.5 py-0.5 text-xs font-semibold ${RARITY_STYLES[rarity.tone]}`}>
                {rarity.label} <span className="font-mono tabular-nums">{chance}%</span>
              </span>
              </>
            );
            const box = 'flex w-full items-center gap-2 rounded-sm border border-ink/15 bg-paper px-2 py-1.5 text-left';
            return (
              <li key={name}>
                {/* Clicando, abre a ficha do Pokémon no "Onde encontrar", já neste jogo. */}
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(name, group.key)}
                    title={`Onde encontrar ${formatSlug(name)} em ${group.label}`}
                    className={`${box} cursor-pointer transition-colors hover:border-ink hover:bg-paper-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={box}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

/**
 * Onde encontrar o item: os Pokémon selvagens que o seguram, jogo a jogo, do mais antigo ao mais novo, como o
 * "Onde encontrar" dos Pokémon. A PokéAPI não tem os itens no chão nem os das lojas; só este dado.
 */
function HeldBySection({ groups, onSelect }) {
  const [openKey, setOpenKey] = useState(null);
  const toggle = (key) => setOpenKey((current) => (current === key ? null : key));
  if (groups.length === 0) return null;
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2 border-b border-ink/30 pb-1">
        <h3 className="font-reading text-xs font-semibold text-ink-soft">Onde encontrar</h3>
        <span className="font-reading text-xs text-ink-soft">{groups.length} {groups.length === 1 ? 'jogo' : 'jogos'}</span>
      </div>
      <p className="font-reading text-sm text-ink-soft">Segurado por Pokémon selvagens: capture ou use Thief/Covet para pegar.</p>
      <ul className="space-y-1.5">
        {groups.map((group) => (
          <HeldByGame key={group.key} group={group} open={openKey === group.key} onToggle={toggle} onSelect={onSelect} />
        ))}
      </ul>
    </section>
  );
}

// Nome do jogo de um version group da PokéAPI ("black-white" → "Black / White").
const versionGroupLabel = (group) => MOVE_GAMES.find((game) => game.groups.includes(group))?.label ?? formatSlug(group);

/**
 * Como a habilidade mudou entre os jogos: primeiro o efeito de hoje, depois os antigos, do mais recente ao mais
 * antigo ("Antes de Black / White: ...").
 */
function ChangesSection({ current, changes }) {
  if (!changes?.length) return null;
  const entries = [
    { key: 'now', label: 'Hoje', effect: current },
    ...changes.map((change) => ({
      key: change.versionGroup,
      label: change.versionGroup ? `Antes de ${versionGroupLabel(change.versionGroup)}` : 'Antes',
      effect: change.effect,
    })),
  ].filter((entry) => entry.effect);
  return (
    <section className="space-y-2">
      <h3 className="flex items-baseline justify-between gap-2 border-b border-ink/30 pb-1 font-reading text-xs font-semibold text-ink-soft">
        Mudanças entre gerações
        {entries.some((entry) => entry.effect.lang === 'en') && <span className="font-normal">texto em inglês</span>}
      </h3>
      <ol className="space-y-1.5">
        {entries.map(({ key, label, effect }, index) => (
          <li key={key} className={`rounded-sm border-[1.5px] px-3 py-2 ${index === 0 ? 'border-ink/70 bg-paper-2' : 'border-ink/25 bg-paper'}`}>
            <p className={`font-reading text-xs font-semibold ${index === 0 ? 'text-ink' : 'text-ink-soft'}`}>{label}</p>
            <p lang={effect.lang} className="mt-0.5 font-reading text-sm leading-relaxed text-ink">{effect.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EvolutionSide({ name, id }) {
  return (
    <span className="flex min-w-0 items-center gap-1">
      <img src={thumbnailSpriteUrl(id)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />
      <span className="truncate font-reading text-sm font-semibold text-ink">{formatSlug(name)}</span>
    </span>
  );
}

/** Evoluções que o item causa: quem evolui, em quem, e como (usar, trocar segurando, subir de nível segurando). */
function EvolutionSection({ evolutions }) {
  if (!evolutions?.length) return null;
  return (
    <section className="space-y-2">
      <h3 className="border-b border-ink/30 pb-1 font-reading text-xs font-semibold text-ink-soft">Evolução</h3>
      <ul className="space-y-1.5">
        {evolutions.map((evolution) => (
          <li
            key={`${evolution.from}-${evolution.to}-${evolution.trigger}-${evolution.gender}-${evolution.timeOfDay}`}
            className="rounded-sm border-[1.5px] border-ink/70 bg-paper-2 px-2.5 py-1.5"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <EvolutionSide name={evolution.from} id={evolution.fromId} />
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-soft" aria-label="evolui em" />
              <EvolutionSide name={evolution.to} id={evolution.toId} />
            </div>
            <p className="mt-0.5 font-reading text-xs text-ink-soft">{evolutionConditionLabel(evolution)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const attributesFor = (info) =>
  ATTRIBUTES[info.kind](info).filter(([, value]) => value != null && value !== false);

const LANGUAGE_NOTE = { en: 'texto em inglês' };

// `aside`: no lugar da nota do idioma (o botão da tradução, no efeito em batalha).
function TextBlock({ title, entries, aside = null }) {
  const shown = entries.filter(Boolean);
  if (shown.length === 0) return null;
  const note = !aside && LANGUAGE_NOTE[shown.find((entry) => LANGUAGE_NOTE[entry.lang])?.lang];
  return (
    <section className="space-y-1.5">
      <h3 className="flex items-baseline justify-between gap-2 border-b border-ink/30 pb-1 font-reading text-xs font-semibold text-ink-soft">
        {title}
        {note && <span className="font-normal">{note}</span>}
        {aside}
      </h3>
      {shown.map((entry, index) => (
        <p
          key={entry.text}
          lang={entry.lang}
          className={`whitespace-pre-line font-reading text-[15px] leading-relaxed ${
            index === 0 && shown.length > 1 ? 'font-semibold text-ink' : 'text-ink'
          }`}
        >
          {entry.text}
        </p>
      ))}
    </section>
  );
}

/**
 * Modal de detalhes de um golpe, habilidade ou item. `name` aceita o slug da PokéAPI ("kings-shield")
 * ou o nome de exibição da Smogon ("King's Shield").
 */
function MoveAbilityModal({ kind, name, onClose, onSelectHolder }) {
  const { label, icon: Icon, load } = KINDS[kind];
  const slug = toPokeApiSlug(name);
  const [state, setState] = useState({ status: 'loading', info: null });
  const titleId = useId();
  const closeRef = useRef(null);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', info: null });
    load(slug)
      .then((info) => active && setState({ status: 'ready', info }))
      .catch(() => active && setState({ status: 'error', info: null }));
    return () => { active = false; };
  }, [load, slug]);

  useModalBehavior(onClose, closeRef);

  const { status, info } = state;
  const title = info?.name ?? { text: formatSlug(slug), lang: 'en' };
  // Nos itens o efeito completo só repete o resumo com o contexto de uso na frente ("Used on a party Pokémon: ...");
  // nos golpes e habilidades a PokéAPI às vezes repete o resumo como efeito completo.
  const repeatsSummary = (kind === 'item' && info?.shortEffect) || info?.effect?.text === info?.shortEffect?.text;
  const detailedEffect = repeatsSummary ? null : info?.effect;
  // Tradução por IA do efeito curto em inglês. Ligada, ela entra no lugar do resumo e do efeito completo (que não
  // foi traduzido). Itens sem resumo usam o efeito completo como texto em inglês.
  const translation = useEffectTranslation(kind);
  const englishEffect = [info?.shortEffect, info?.effect].find((entry) => entry?.lang === 'en') ?? null;
  const translatedEffect = englishEffect ? translation.translate(slug, { chance: info.effectChance }) : null;
  const translationToggle = englishEffect && (translatedEffect || !translation.on) && (
    <EffectTranslationToggle on={Boolean(translatedEffect)} onToggle={translation.toggle} />
  );
  // A descrição dos jogos também tem tradução; o botão é o mesmo (troca os dois textos juntos).
  const flavorTranslation = useEffectTranslation(kind, 'flavor');
  const englishDescription = info?.description?.lang === 'en' ? info.description : null;
  const translatedDescription = englishDescription ? flavorTranslation.translate(slug) : null;
  const descriptionToggle = englishDescription && (translatedDescription || !flavorTranslation.on) && (
    <EffectTranslationToggle on={Boolean(translatedDescription)} onToggle={flavorTranslation.toggle} />
  );

  // Portal: fica fora do drawer, que tem rolagem própria e cantos recortados.
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim p-4 animate-fade-in motion-reduce:animate-none md:bg-scrim/80"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="paper-card relative flex max-h-[85vh] w-full max-w-lg flex-col shadow-panel animate-bubble-pop motion-reduce:animate-none"
      >
        <header className="flex items-start gap-3 border-b-[1.5px] border-ink px-6 pb-4 pt-5">
          <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper-2 text-ink shadow-hard-sm">
            {state.info?.sprite ? (
              <img src={state.info.sprite} alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain [image-rendering:pixelated]" />
            ) : (
              <Icon className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-hand text-lg leading-none text-ink-soft">{label}</p>
            <h2
              id={titleId}
              lang={title.lang}
              className="mt-0.5 font-serif text-2xl font-black capitalize leading-tight tracking-tight text-ink"
            >
              {title.text}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink bg-paper text-ink transition-colors hover:bg-paper-2"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto overscroll-contain px-6 pb-6 pt-4" aria-live="polite">
          {status === 'loading' && (
            <p className="flex items-center justify-center gap-2 py-10 font-reading text-sm text-ink-soft">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Consultando a PokéAPI...
            </p>
          )}

          {status === 'error' && (
            <p className="flex items-center justify-center gap-2 py-10 text-center font-reading text-sm text-vermilion">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Não foi possível carregar os dados de “{formatSlug(slug)}”.
            </p>
          )}

          {status === 'ready' && (
            <>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {attributesFor(info).map(([term, value]) => (
                  <div key={term} className="rounded-sm border-[1.5px] border-ink/70 bg-paper-2 px-3 py-2">
                    <dt className="font-reading text-xs font-semibold text-ink-soft">{term}</dt>
                    <dd className="mt-0.5 font-reading text-[15px] font-semibold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              {info.kind === 'item' && <ItemAttributes attributes={info.attributes} />}

              <TextBlock
                title="Descrição"
                entries={[translatedDescription ?? info.description]}
                aside={descriptionToggle}
              />
              <TextBlock
                title="Efeito em batalha"
                entries={translatedEffect ? [translatedEffect] : [info.shortEffect, detailedEffect]}
                aside={translationToggle}
              />
              <ChangesSection current={translatedEffect ?? info.shortEffect ?? info.effect} changes={info.changes} />
              <EvolutionSection evolutions={info.evolutions} />
              {info.heldBy && <HeldBySection groups={info.heldBy} onSelect={onSelectHolder} />}

              {!info.description && !info.shortEffect && !info.effect && (
                <p className="font-reading text-sm text-ink-soft">A PokéAPI ainda não tem descrição para este registro.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default memo(MoveAbilityModal);
