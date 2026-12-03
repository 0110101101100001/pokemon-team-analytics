import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3, BookOpen, Check, Images, MoreHorizontal, NotebookPen, Scale, Search, Sparkles, Swords, Volume2, X,
} from 'lucide-react';
import PokemonTypeBadge, { TYPE_INK } from './PokemonTypeBadge';
import PokemonEncounters from './PokemonEncounters';
import EvolutionTree from './EvolutionTree';
import PokemonCry from './PokemonCry';
import MoveAbilityModal from './MoveAbilityModal';
import PokemonBuilds from './PokemonBuilds';
import FavoriteButton from './FavoriteButton';
import { capitalize } from '../utils/typeColors';
import {
  fetchEvolutionChain, fetchMove, fetchPokemonDetail, fetchPokemonSpecies, movePowerOf, thumbnailSpriteUrl,
} from '../services/api';
import { fetchSmogonNames, fetchSmogonStats } from '../services/smogonMeta';
import { blobStyle } from '../utils/blob';
import { usePreferences } from '../preferences/usePreferences';
import { hasFemaleSprite, heroSpriteSources, isPixelSprite, preloadHeroSprite } from '../services/sprites';
import { FORMAT_STATS_TIER } from '../preferences/preferences';
import { formatHeight, formatWeight } from '../utils/units';
import { resolveSmogonName } from '../utils/smogon';
import { SmeargleSway } from './SmeargleLoader';
import BrushLoader from './BrushLoader';
import SpeedTierTable from './SpeedTierTable';
import SpeciesFacts from './SpeciesFacts';
import HeightScale from './HeightScale';
import GameSpritesModal from './GameSpritesModal';
import SheetTabs from './sheet/SheetTabs';
import SheetMoreMenu from './sheet/SheetMoreMenu';
import { useCryPlayer } from '../hooks/useCryPlayer';
import { useLoadedSprite } from '../hooks/useLoadedSprite';
import { isLengthMeasured } from '../utils/heightNote';
import { SPRITES_BASE } from '../services/sprites';
import BreedingPartners, { BreedingBasics } from './BreedingFacts';
import GmaxMoveCard from './GmaxMoveCard';
import { gmaxMoveFor } from '../data/gmaxMoves';
import { zMovesFor } from '../data/zMoves';
import SpecialMoveCard from './moves/SpecialMoveCard';
import { DAMAGE_CLASS_LABELS, MOVE_NAME_BUTTON } from './moves/moveTableStyles';
import { teamSlotFor } from '../utils/teamScore';
import { COMPARE_LIMIT } from '../utils/compare';
import { BrushHighlight } from './InkDecor';
import { defensiveProfile } from '../data/typeChart';
import { activeMoveGame, gamesWithMoves, groupByGeneration, versionGroupsOf } from '../utils/moveGames';
import { formatPercent } from '../utils/formatPercent';
import { moveName } from '../utils/moveNames';

/* ---------------------------------------------------------------- dados estáticos */


const STAT_LABELS = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Atq. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Velocidade',
};

const SMOGON_TIERS = [
  { value: 'gen9ou', label: 'Gen 9 OU' },
  { value: 'gen9ubers', label: 'Gen 9 Ubers' },
  { value: 'gen9uu', label: 'Gen 9 UU' },
  { value: 'gen9ru', label: 'Gen 9 RU' },
  { value: 'gen9nu', label: 'Gen 9 NU' },
  { value: 'gen9pu', label: 'Gen 9 PU' },
  { value: 'gen9lc', label: 'Gen 9 LC' },
  { value: 'gen9doublesou', label: 'Gen 9 Doubles OU' },
];

const LEARN_METHODS = [
  { value: 'level-up', label: 'Por nível' },
  { value: 'machine', label: 'TM / TR' },
  { value: 'egg', label: 'Ovo' },
];
const LEARN_METHOD_SET = new Set(LEARN_METHODS.map((m) => m.value));
// Abas extras, logo depois de "Ovo": o golpe Z exclusivo (quando a forma tem) e o golpe G-Max (formas Gigantamax).
const Z_METHOD = { value: 'z', label: 'Z exclusivo' };
const GMAX_METHOD = { value: 'gmax', label: 'G-Max' };

const TABS = [
  { value: 'overview', label: 'Resumo', icon: BookOpen },
  { value: 'competitive', label: 'Competitivo', icon: BarChart3 },
  { value: 'moves', label: 'Golpes', icon: Swords },
  { value: 'builds', label: 'Builds', icon: NotebookPen },
];

const EFFECTIVENESS_ROWS = {
  weak: [
    { key: 'quadruple', multiplier: '4×', label: 'Fraqueza extrema', tone: 'bg-eff-weak4 text-fixed-light' },
    { key: 'double', multiplier: '2×', label: 'Fraqueza', tone: 'bg-eff-weak2 text-fixed-light' },
  ],
  // Cores fixas (--eff-* em themes.css): as do tema mudavam de matiz e a resistência podia sair azul ou roxa.
  resist: [
    { key: 'half', multiplier: '½×', label: 'Resistência', tone: 'bg-eff-resist2 text-fixed-light' },
    { key: 'quarter', multiplier: '¼×', label: 'Resistência dupla', tone: 'bg-eff-resist4 text-fixed-light' },
    { key: 'immune', multiplier: '0×', label: 'Imunidade', tone: 'bg-ink text-paper' },
  ],
};

const PAPER_BG = {
  backgroundImage: 'var(--paper-grain)',
  backgroundSize: '220px 220px',
};

// As mesmas peças do resto do site impresso: folha, rótulo, campo, carimbo de opção e botão de contorno.
const SHEET = 'paper-card';
const LABEL = 'font-reading text-xs font-semibold text-ink-soft';
const FIELD = 'h-9 cursor-pointer rounded-sm border-[1.5px] border-ink bg-paper px-3 font-reading text-sm font-medium text-ink transition-colors hover:border-ink focus:border-paint-cobalt focus:outline-none focus:ring-2 focus:ring-paint-cobalt/40';
// Opções (formas, tiers): carimbos de contorno; a escolhida sai em vermelhão, sem fundo preenchido.
// Fundo liso: o grão do papel do card passava atrás das letras e derrubava o contraste nos temas escuros.
const PILL = 'cursor-pointer rounded-sm border-[1.5px] bg-surface px-3 py-1.5 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
const PILL_ON = 'border-vermilion font-semibold text-vermilion';
const PILL_OFF = 'border-ink/40 font-medium text-ink hover:border-ink';
const ROUND_BUTTON = 'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-sm border-[1.5px] font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';
const ROUND_IDLE = 'border-ink/60 text-ink hover:border-ink hover:bg-paper-2';
// Habilidades e golpes que abrem o modal de detalhes.
const CLICKABLE = 'transition-colors enabled:cursor-pointer enabled:hover:border-olive enabled:hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt';

/* ---------------------------------------------------------------- helpers puros */

// A Smogon lista "Nothing" e "Other" entre golpes e habilidades; não existem na PokéAPI.
const isSmogonPlaceholder = (name) => /^(nothing|other)$/i.test(name);

function formatFormName(formName) {
  if (!formName) return '';
  return formName
    .replace(/-mega-x$/i, ' Mega X')
    .replace(/-mega-y$/i, ' Mega Y')
    .replace(/-rotom-(heat|wash|frost|fan|mow)$/i, ' Rotom $1')
    .replace(/-(mega|primal|alola|galar|hisui|paldea|partner)$/i, ' $1')
    .split('-')
    .map(capitalize)
    .join(' ');
}

const getCleanPokemonName = (name) => (name ? name.toLowerCase().trim() : '');

const formatDexNumber = (id) => `Nº ${String(id ?? 0).padStart(4, '0')}`;

// Golpes do Pokémon num jogo: `versionGroups` são os version groups do jogo (o base e as DLCs).
function collectLearnset(moves, versionGroups) {
  const groups = new Set(versionGroups);
  const seen = new Set();
  const learnset = [];
  for (const { move, version_group_details } of moves) {
    for (const vgd of version_group_details) {
      const method = vgd.move_learn_method.name;
      if (!groups.has(vgd.version_group.name) || !LEARN_METHOD_SET.has(method)) continue;
      const level = method === 'level-up' ? vgd.level_learned_at : null;
      const id = `${move.name}-${method}-${level}`;
      if (seen.has(id)) continue;
      seen.add(id);
      learnset.push({ id, name: move.name, url: move.url, learn_method: method, level });
    }
  }
  return learnset;
}

// Fraquezas e resistências da forma, pela tabela de tipos do site (data/typeChart.js): sem pedir os tipos à PokéAPI.
function typeEffectivenessOf(types) {
  const profile = defensiveProfile(types.map((t) => t.type.name));
  return { immune: profile.x0, quarter: profile.x025, half: profile.x05, double: profile.x2, quadruple: profile.x4 };
}

// A Smogon agrupa o que sobra em "Other"; não é uma habilidade, item, golpe nem spread de verdade.
const topEntries = (record, count) =>
  Object.entries(record ?? {})
    .filter(([name]) => name.toLowerCase() !== 'other')
    .sort(([, a], [, b]) => b - a)
    .slice(0, count);

// "Natureza:HP/Atk/Def/SpA/SpD/Spe", com seis valores de EV.
const SPREAD_PATTERN = /^([A-Za-z]+):(\d+(?:\/\d+){5})$/;

/** Spreads mais usadas, já decompostas; entradas fora do formato (como "Other") ficam de fora. */
function topSpreads(record, count) {
  return topEntries(record, Infinity)
    .map(([key, pct]) => {
      const match = SPREAD_PATTERN.exec(key);
      return match && { key, nature: match[1], evs: match[2].split('/').map(Number), pct };
    })
    .filter(Boolean)
    .slice(0, count);
}

/* ---------------------------------------------------------------- sub-componentes */

const TEAM_BUTTON = {
  ok: { action: 'Adicionar {name} ao time', short: 'Time', title: 'Adicionar ao Team Builder' },
  taken: { action: 'Tirar {name} do time', short: 'No time', title: 'No Team Builder: clique para tirar do time' },
  full: { action: 'Time completo', short: 'Completo', title: 'O time já tem 6 Pokémon: remova um no Team Builder' },
};

/**
 * Botão da ficha que alterna o Pokémon no Team Builder: adiciona, e um novo clique tira do time.
 * Com o time cheio (e o Pokémon fora dele) fica desativado.
 */
/** Ícone que dá um pulo a cada toque no botão (a chave nova reinicia a animação). */
function BumpIcon({ bumps, icon: Icon }) {
  return (
    <span key={bumps} className={`inline-flex ${bumps ? 'animate-bubble-pop motion-reduce:animate-none' : ''}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

function TeamToggleButton({ entry, team, onToggle }) {
  const [bumps, setBumps] = useState(0);
  const status = teamSlotFor(team, entry);
  const { action, short, title } = TEAM_BUTTON[status];
  const Icon = status === 'taken' ? Check : Swords;
  return (
    <button
      type="button"
      onClick={() => {
        setBumps((count) => count + 1);
        onToggle(entry);
      }}
      disabled={status === 'full'}
      aria-pressed={status === 'taken'}
      aria-label={action.replace('{name}', formatFormName(entry.name))}
      title={title}
      className={`${ROUND_BUTTON} px-3 text-xs font-bold disabled:cursor-default ${
        // A ação principal da ficha: preenchida na cor de destaque enquanto o Pokémon não está no time.
        status === 'taken'
          ? 'border-olive bg-olive/15 text-olive-ink hover:bg-olive/25'
          : status === 'full'
            ? `${ROUND_IDLE} opacity-50`
            : 'border-ink bg-accent-fill text-accent-on hover:bg-[var(--accent-fill-hover)]'
      }`}
    >
      <BumpIcon bumps={bumps} icon={Icon} />
      <span className="hidden sm:inline">{short}</span>
    </button>
  );
}

// Alvo de toque de 44 × 44 da barra de topo do celular.
const MOBILE_ICON_BUTTON = 'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink transition-colors hover:bg-ink/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt';

const TEAM_MENU_LABEL = { ok: 'Adicionar ao time', taken: 'Tirar do time', full: 'Adicionar ao time' };

/**
 * Itens do menu "Mais ações" (celular): as mesmas ações dos botões do desktop, com ícone e texto. Time e comparar só
 * aparecem para Pokémon que estão na grade, como no desktop.
 */
function moreItems({ entry, name, team, compared, onToggleTeam, onToggleCompare, onOpenSprites, cry }) {
  const items = [];
  if (onToggleTeam && entry) {
    const status = teamSlotFor(team, entry);
    items.push({
      key: 'team',
      label: TEAM_MENU_LABEL[status],
      icon: status === 'taken' ? Check : Swords,
      pressed: status === 'taken',
      disabled: status === 'full',
      hint: status === 'full' ? TEAM_BUTTON.full.title : undefined,
      onSelect: () => onToggleTeam(entry),
    });
  }
  if (onToggleCompare && entry) {
    const selected = compared.includes(name);
    const full = !selected && compared.length >= COMPARE_LIMIT;
    items.push({
      key: 'compare',
      label: selected ? 'Tirar da comparação' : 'Comparar',
      icon: Scale,
      pressed: selected,
      disabled: full,
      hint: full ? `A comparação já tem ${COMPARE_LIMIT} Pokémon` : undefined,
      onSelect: () => onToggleCompare(name),
    });
  }
  items.push({ key: 'sprites', label: 'Sprites', icon: Images, onSelect: onOpenSprites });
  items.push({
    key: 'cry',
    label: 'Ouvir o cry',
    icon: Volume2,
    disabled: !cry.src,
    hint: cry.status === 'error' ? 'Cry indisponível; toque para tentar de novo' : undefined,
    onSelect: cry.play,
  });
  return items;
}

/** Alterna o Pokémon na comparação (até quatro); com a lista cheia e ele fora dela, fica desativado. */
function CompareToggleButton({ name, compared, onToggle }) {
  const [bumps, setBumps] = useState(0);
  const selected = compared.includes(name);
  const full = !selected && compared.length >= COMPARE_LIMIT;
  const label = formatFormName(name);
  return (
    <button
      type="button"
      onClick={() => {
        setBumps((count) => count + 1);
        onToggle(name);
      }}
      disabled={full}
      aria-pressed={selected}
      aria-label={selected ? `Tirar ${label} da comparação` : `Comparar ${label}`}
      title={full ? `A comparação já tem ${COMPARE_LIMIT} Pokémon: tire um para incluir este` : undefined}
      className={`${ROUND_BUTTON} px-3 text-xs font-bold disabled:cursor-default ${
        selected ? 'border-paint-cobalt bg-paint-cobalt/15 text-accent-text hover:bg-paint-cobalt/25' : `${ROUND_IDLE} disabled:opacity-50`
      }`}
    >
      <BumpIcon bumps={bumps} icon={Scale} />
      <span className="hidden sm:inline">{selected ? 'Comparando' : 'Comparar'}</span>
    </button>
  );
}

function TabStroke({ active }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 10"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-2 bottom-1 h-[3px] w-[calc(100%-1rem)] origin-left transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
        active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
      }`}
    >
      <path
        style={{ fill: 'var(--accent)' }}
        d="M2 6.1C14 3.3 27 2.5 41 3.1c13 .6 24 1.8 38 1.2 13-.6 25-2.3 38-1.5 1.7.1 2 2.4.3 2.9-12 3.5-25 3.2-38 3.5-14 .3-27-1-41-.7-12 .3-23 1.7-35 1.2C.9 9.6.3 6.5 2 6.1z"
      />
    </svg>
  );
}

// Oito pontos em roda, do mais forte ao mais apagado: girando, o mais forte puxa a fila.
const SPINNER_DOTS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * 2 * Math.PI;
  return { cx: 12 + 8 * Math.sin(angle), cy: 12 - 8 * Math.cos(angle), opacity: 1 - index * 0.11 };
});

/**
 * Pontinhos girando, translúcidos, sobre o sprite enquanto o GIF baixa. Só aparece depois de um instante: o que vem
 * do cache troca antes, sem piscar o indicador. Com movimento reduzido, os pontos ficam parados.
 */
function SpriteSpinner({ active }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(timer);
  }, [active]);
  if (!visible) return null;
  return (
    <span role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center animate-fade-in motion-reduce:animate-none">
      {/* Ponto em tinta com contorno de papel: aparece sobre sprite claro e escuro. */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-10 w-10 animate-spin text-ink opacity-75 [animation-duration:900ms] motion-reduce:animate-none">
        {SPINNER_DOTS.map(({ cx, cy, opacity }) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" fill="currentColor" stroke="var(--paper)" strokeWidth="0.9" opacity={opacity} />
        ))}
      </svg>
      <span className="sr-only">Carregando o sprite</span>
    </span>
  );
}

/**
 * Sprite grande da ficha. O GIF (ou a arte) baixa fora da tela (useLoadedSprite): até ele ficar pronto aparece o
 * `placeholder`, o 2D que o card da grade já deixou no cache, e numa troca (shiny, fêmea, costas) o sprite anterior
 * fica até o novo estar decodificado. O texto alternativo nunca toma o lugar da imagem.
 * Com `onFlip`, um clique vira o Pokémon (de costas e de volta), mas só na pixel art: a arte oficial não tem costas,
 * e nela o sprite não é botão. `onPreloadFlip` adianta o lado de lá quando o ponteiro chega no sprite.
 */
const HeroSprite = memo(function HeroSprite({ sources, placeholder, alt, onLoad, back = false, onFlip, onPreloadFlip }) {
  const { src: loaded, pending } = useLoadedSprite(sources, onLoad);
  const [placeholderFailed, setPlaceholderFailed] = useState(false);
  const src = loaded ?? (placeholderFailed ? null : placeholder);
  const spinner = <SpriteSpinner active={pending} />;
  if (!src) return <span role="img" aria-label={alt} className="relative block h-full w-full">{spinner}</span>;
  // Pixel art (2D e os animados) cresce sem borrar; a arte oficial fica lisa.
  const pixel = isPixelSprite(src);

  const image = (
    <img
      src={src}
      alt={alt}
      width={80}
      height={80}
      decoding="async"
      onError={loaded ? undefined : () => setPlaceholderFailed(true)}
      className={`relative h-full w-full object-contain text-transparent ${pixel ? '[image-rendering:pixelated] scale-[1.35]' : ''}`}
    />
  );
  if (!onFlip || !pixel) return <span className="relative block h-full w-full">{image}{spinner}</span>;
  return (
    <button
      type="button"
      onClick={onFlip}
      onPointerEnter={onPreloadFlip}
      onFocus={onPreloadFlip}
      aria-pressed={back}
      aria-label={back ? `${alt} de costas: virar de frente` : `${alt}: virar de costas`}
      title={back ? 'Virar de frente' : 'Virar de costas'}
      className="relative h-full w-full cursor-pointer rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
    >
      {image}
      {spinner}
    </button>
  );
});

const SectionCard = memo(function SectionCard({ title, action, className = '', children }) {
  return (
    <section className={`${SHEET} space-y-3 p-4 sm:p-5 ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-base font-bold tracking-tight text-ink">{title}</h3>
        {action}
      </header>
      {children}
    </section>
  );
});

// Barra na cor do atributo (tokens --stat-*, themes.css); o comprimento é o valor (de 255), escrito ao lado.
const StatBar = memo(function StatBar({ name, value }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-20 font-semibold text-brown">{STAT_LABELS[name] ?? capitalize(name)}</span>
      <div className="brush-bar-track flex-1">
        <div className="brush-bar" style={{ width: `max(${(value / 255) * 100}%, 4px)`, backgroundColor: `var(--stat-${name}, var(--stat-hp))` }} />
      </div>
      <span className="w-8 text-right font-mono font-bold tabular-nums text-ink">{value}</span>
    </div>
  );
});

const EffectivenessRow = memo(function EffectivenessRow({ types, multiplier, label, tone }) {
  if (!types?.length) return null;
  return (
    <div className="flex items-start gap-3 p-2.5 rounded-md border border-ink/12 bg-paper">
      <span className={`shrink-0 w-11 py-1 rounded-md text-center text-xs font-black ${tone}`}>{multiplier}</span>
      <div className="space-y-1">
        <span className={`block ${LABEL}`}>{label}</span>
        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => <PokemonTypeBadge key={t} type={t} />)}
        </div>
      </div>
    </div>
  );
});

const UsageChip = memo(function UsageChip({ name, pct, onSelect }) {
  const Tag = onSelect ? 'button' : 'span';
  const interactive = onSelect && { type: 'button', onClick: () => onSelect(name), disabled: isSmogonPlaceholder(name) };
  return (
    <Tag
      {...interactive}
      className={`inline-flex items-center gap-1.5 rounded-sm border border-ink/20 bg-paper px-3 py-1.5 text-xs font-semibold capitalize ${onSelect ? CLICKABLE : ''}`}
    >
      <span className="text-ink">{name}</span>
      <span className="text-xs font-bold text-umber">{formatPercent(pct)}</span>
    </Tag>
  );
});

// `pct` já vem em percentual (os valores de `smogon.spreads` somam 100).
const SpreadCard = memo(function SpreadCard({ index, nature, evs, pct }) {
  const [hp, atk, def, spa, spd, spe] = evs;
  return (
    <div className="p-3 rounded-md border border-ink/12 bg-paper">
      <div className="flex items-center justify-between mb-1.5 text-xs font-bold text-ink">
        <span>
          Build {index + 1}
          <span className="ml-1 font-normal text-xs text-umber">({formatPercent(pct)})</span>
        </span>
        <span className="font-reading text-xs font-semibold text-ink-soft">{nature}</span>
      </div>
      <p className="text-xs font-mono text-umber bg-page p-1.5 rounded-md">
        {hp} HP / {atk} Atk / {def} Def / {spa} SpA / {spd} SpD / {spe} Spe
      </p>
    </div>
  );
});

/* ---------------------------------------------------------------- drawer */

export default function PokemonDrawer({
  pokemonName, onClose, onSmogonDataFound, favorites, gridEntries, onToggleFavorite, team, onToggleTeam, compared, onToggleCompare, onSelectPokemon,
}) {
  const [detail, setDetail] = useState(null);
  const [species, setSpecies] = useState(null);
  const [forms, setForms] = useState([]);
  const [baseFormName, setBaseFormName] = useState(null);
  const [currentFormName, setCurrentFormName] = useState(null);
  const [evolutionChain, setEvolutionChain] = useState(null);
  const [typeEffectiveness, setTypeEffectiveness] = useState(null);
  const [loading, setLoading] = useState(true);

  const { values: preferences } = usePreferences();
  const [shiny, setShiny] = useState(preferences.shiny_sprites);
  // A fêmea vale só para o Pokémon (ou forma) em que foi escolhida: outro id volta ao macho.
  const [femaleId, setFemaleId] = useState(null);
  // Sprites por geração: o modal só monta (e só baixa imagens) depois do clique.
  const [spritesOpen, setSpritesOpen] = useState(false);
  // Menu "Mais ações" da barra de topo no celular; o cry dele usa a mesma lógica do botão do desktop.
  const [moreOpen, setMoreOpen] = useState(false);
  const cry = useCryPlayer({ criesUrl: detail?.cries?.latest, pokemonId: detail?.id });
  // Aba de abertura (Preferências): lida em cada troca de Pokémon, sem refazer o carregamento quando muda.
  const startTab = useRef(preferences.sheet_tab);
  startTab.current = preferences.sheet_tab;
  const [activeTab, setActiveTab] = useState(preferences.sheet_tab);

  const [smogon, setSmogon] = useState(null);
  const [smogonLoading, setSmogonLoading] = useState(false);
  // false: o Pokémon (ou a forma) não tem nome na Smogon, logo nenhuma estatística de uso; null enquanto não se sabe.
  const [smogonListed, setSmogonListed] = useState(null);
  const [smogonError, setSmogonError] = useState(false);
  const [selectedSmogonTier, setSelectedSmogonTier] = useState(FORMAT_STATS_TIER[preferences.default_format] ?? 'gen9ou');

  const [moveset, setMoveset] = useState([]);
  const [movesetLoading, setMovesetLoading] = useState(false);
  const [movesVisited, setMovesVisited] = useState(false);
  const [movesetSearch, setMovesetSearch] = useState('');
  const [learnMethod, setLearnMethod] = useState('level-up');
  // Golpes da forma (o campo `moves` da PokéAPI): dizem em quais jogos o Pokémon está. null até carregar.
  const [learnMoves, setLearnMoves] = useState(null);
  // Jogo escolhido no filtro; vale enquanto o Pokémon estiver nele (senão, o mais novo em que ele está).
  const [chosenGame, setChosenGame] = useState(null);
  const moveGames = useMemo(() => gamesWithMoves(learnMoves, LEARN_METHOD_SET), [learnMoves]);
  const activeGame = activeMoveGame(moveGames, chosenGame);
  const moveGameGroups = useMemo(() => groupByGeneration(moveGames), [moveGames]);

  // Golpe, habilidade ou item aberto no modal de detalhes: { kind, name } | null
  const [infoEntry, setInfoEntry] = useState(null);

  // Invalida respostas de troca de forma pendentes (troca rápida, mudança de Pokémon ou unmount).
  const formRequestRef = useRef(0);

  useEffect(() => {
    let active = true;
    formRequestRef.current++;
    setLoading(true);
    setActiveTab(startTab.current);
    // Outro Pokémon: o learnset só volta a ser baixado se a aba Golpes for aberta (ou for a de abertura).
    setMovesVisited(startTab.current === 'moves');
    const cleanName = getCleanPokemonName(pokemonName);

    (async () => {
      try {
        // Caminho rápido: na maioria das espécies o slug do Pokémon é o da espécie.
        // Para formas (landorus-therian, deoxys-attack…) a espécie vem do próprio detalhe.
        const [d, guessedSpecies] = await Promise.all([
          fetchPokemonDetail(cleanName),
          fetchPokemonSpecies(cleanName),
        ]);
        const s = guessedSpecies?.name === d.species?.name
          ? guessedSpecies
          : await fetchPokemonSpecies(d.species?.name ?? cleanName);
        const effectiveness = typeEffectivenessOf(d.types);
        const chainData = s?.evolution_chain?.url ? await fetchEvolutionChain(s.evolution_chain.url) : null;
        if (!active) return;

        const varieties = s?.varieties ?? [];
        setDetail(d);
        setSpecies(s);
        setForms(varieties.filter((v) => !v.is_default).map((v) => v.pokemon.name));
        setBaseFormName(varieties.find((v) => v.is_default)?.pokemon.name ?? cleanName);
        setCurrentFormName(cleanName);
        setTypeEffectiveness(effectiveness);
        setEvolutionChain(chainData?.chain ?? null);
      } catch (err) {
        console.error('Erro ao carregar Pokémon:', err);
        if (active) setDetail(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      formRequestRef.current++;
    };
  }, [pokemonName]);

  // As estatísticas são buscadas pelo nome exato da variedade na Smogon ("Urshifu-Rapid-Strike").
  // Uma forma sem nome próprio na Smogon fica sem dados; nunca recebe os da espécie base.
  const speciesName = species?.name ?? detail?.species?.name;
  const variety = useMemo(
    () => ({ name: currentFormName, species: speciesName, isForm: currentFormName !== baseFormName }),
    [currentFormName, speciesName, baseFormName],
  );
  useEffect(() => {
    if (!currentFormName || !speciesName) return;
    const controller = new AbortController();
    setSmogonLoading(true);
    setSmogonError(false);
    setSmogonListed(null);

    fetchSmogonNames()
      .then((names) => {
        const smogonName = resolveSmogonName(variety, names);
        if (!controller.signal.aborted) setSmogonListed(Boolean(smogonName));
        return smogonName && !controller.signal.aborted
          ? fetchSmogonStats(smogonName, selectedSmogonTier, { signal: controller.signal })
          : null;
      })
      .then((stats) => {
        if (controller.signal.aborted) return;
        setSmogon(stats);
        if (stats) onSmogonDataFound?.(pokemonName);
      })
      .catch((err) => {
        if (err.name === 'AbortError' || controller.signal.aborted) return;
        setSmogonListed(null);
        setSmogon(null);
        setSmogonError(true);
      })
      .finally(() => { if (!controller.signal.aborted) setSmogonLoading(false); });

    return () => controller.abort();
  }, [variety, currentFormName, speciesName, selectedSmogonTier, pokemonName, onSmogonDataFound]);

  // A lista de golpes da forma (e com ela os jogos do filtro) só é buscada quando a aba Golpes é aberta.
  useEffect(() => {
    if (!detail || !movesVisited) return undefined;
    let active = true;
    setLearnMoves(null);
    // Megas e Gigantamax vêm da PokéAPI sem golpes: valem os da forma de origem
    // ("toxtricity-low-key-gmax" → "toxtricity-low-key") ou, sem ela, os da forma padrão.
    const sourceName = detail.moves.length ? null : detail.name.replace(/-gmax$/, '');
    const learnSource = sourceName && sourceName !== detail.name ? sourceName : baseFormName;
    const movesOf = detail.moves.length || !learnSource
      ? Promise.resolve(detail.moves)
      : fetchPokemonDetail(learnSource).then((source) => source.moves).catch(() => []);
    movesOf.then((pokemonMoves) => { if (active) setLearnMoves(pokemonMoves); });
    return () => { active = false; };
  }, [detail, movesVisited, baseFormName]);

  // O learnset do jogo ativo (100–200 requisições, com cache): só os golpes do Pokémon naquele jogo.
  useEffect(() => {
    if (!movesVisited) return undefined;
    if (!learnMoves) {
      setMovesetLoading(true);
      return undefined;
    }
    let active = true;
    setMovesetLoading(true);
    const learnset = activeGame ? collectLearnset(learnMoves, versionGroupsOf(activeGame)) : [];
    Promise.all(learnset.map((entry) => fetchMove(entry.url).then((data) => ({
      ...entry,
      damage_class: data?.damage_class?.name ?? 'status',
      type: data?.type?.name ?? 'normal',
      power: movePowerOf(data),
      accuracy: data?.accuracy ?? null,
      pp: data?.pp ?? null,
    })))).then((rows) => {
      if (!active) return;
      setMoveset(rows);
      setMovesetLoading(false);
    });

    return () => { active = false; };
  }, [learnMoves, activeGame, movesVisited]);

  const handleFormChange = useCallback(async (formName) => {
    const requestId = ++formRequestRef.current;
    setCurrentFormName(formName);
    try {
      const formDetail = await fetchPokemonDetail(getCleanPokemonName(formName));
      const effectiveness = typeEffectivenessOf(formDetail.types);
      if (requestId !== formRequestRef.current) return;
      setDetail(formDetail);
      setTypeEffectiveness(effectiveness);
    } catch (err) {
      console.error('Erro ao trocar forma:', err);
    }
  }, []);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    if (tab === 'moves') setMovesVisited(true);
  }, []);

  const toggleShiny = useCallback(() => setShiny((s) => !s), []);
  // Clique no sprite: o id do Pokémon virado de costas (trocar de forma ou de Pokémon volta de frente).
  const [backId, setBackId] = useState(null);
  const back = backId != null && backId === detail?.id;
  const toggleBack = useCallback(() => setBackId((current) => (current === detail?.id ? null : detail?.id ?? null)), [detail?.id]);
  const genderDiff = hasFemaleSprite(detail);
  const female = genderDiff && femaleId === detail.id;
  const genderLabel = female ? 'Fêmea (trocar para macho)' : 'Macho (trocar para fêmea)';
  const toggleFemale = useCallback(() => setFemaleId((current) => (current === detail?.id ? null : detail?.id ?? null)), [detail?.id]);

  // A outra cor (shiny ou normal) fica pronta antes do clique no botão Shiny:
  // - com prioridade baixa, quando o sprite atual termina de carregar e o navegador fica livre;
  // - com prioridade alta, assim que o ponteiro chega no botão ou ele recebe foco (no celular, no toque).
  // Uma vez por URL (preloadHeroSprite); quem nunca abre uma ficha não baixa nada.
  const detailId = detail?.id;
  const preloadOtherColor = useCallback((priority) => {
    if (detailId) preloadHeroSprite(detailId, { shiny: !shiny, style: preferences.sprite_style, priority });
  }, [detailId, shiny, preferences.sprite_style]);
  // O outro lado (costas ou frente) também: o clique no sprite vira na hora.
  const preloadFlip = useCallback((priority) => {
    if (detailId) preloadHeroSprite(detailId, { shiny, style: preferences.sprite_style, back: !back, priority });
  }, [detailId, shiny, back, preferences.sprite_style]);
  const preloadFlipNow = useCallback(() => preloadFlip('high'), [preloadFlip]);
  const preloadOtherColorSoon = useCallback(() => {
    const run = () => {
      preloadOtherColor('low');
      preloadFlip('low');
    };
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 300);
  }, [preloadOtherColor, preloadFlip]);
  const preloadOtherColorNow = useCallback(() => preloadOtherColor('high'), [preloadOtherColor]);

  const openAbility = useCallback((name) => setInfoEntry({ kind: 'ability', name }), []);
  const openMove = useCallback((name) => setInfoEntry({ kind: 'move', name }), []);
  const openItem = useCallback((name) => setInfoEntry({ kind: 'item', name }), []);
  const closeInfo = useCallback(() => setInfoEntry(null), []);

  // As abas Z e G-Max só existem nas formas que têm o golpe; trocando para outra forma, volta para "Por nível".
  const gmaxMove = gmaxMoveFor(currentFormName);
  const zMoves = useMemo(() => zMovesFor(currentFormName), [currentFormName]);
  const learnMethods = [
    ...LEARN_METHODS,
    ...(zMoves.length ? [Z_METHOD] : []),
    ...(gmaxMove ? [GMAX_METHOD] : []),
  ];
  const activeLearnMethod = learnMethods.some((method) => method.value === learnMethod) ? learnMethod : 'level-up';

  const visibleMoves = useMemo(() => {
    const term = movesetSearch.trim().toLowerCase();
    return moveset
      .filter((m) => m.learn_method === activeLearnMethod && (!term || m.name.includes(term)))
      .sort((a, b) => (a.level ?? Infinity) - (b.level ?? Infinity) || a.name.localeCompare(b.name));
  }, [moveset, activeLearnMethod, movesetSearch]);
  const byLevel = activeLearnMethod === 'level-up';
  const moveColumns = byLevel ? 7 : 6;

  const heroSources = useMemo(
    () => (detail ? heroSpriteSources(detail, { shiny, style: preferences.sprite_style, female, back }) : []),
    [detail, shiny, preferences.sprite_style, female, back],
  );

  const spreads = useMemo(() => topSpreads(smogon?.spreads, 2), [smogon]);

  /* ------------------------------------------------------------ estados vazios */

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-page" style={PAPER_BG}>
        <SmeargleSway label="Carregando a ficha..." />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-page p-6 text-center" style={PAPER_BG}>
        <p className="text-sm font-medium text-umber">Não foi possível carregar “{formatFormName(pokemonName)}”.</p>
        <button type="button" onClick={onClose} className="btn-action">Fechar</button>
      </div>
    );
  }

  /* ------------------------------------------------------------ derivados de render */

  const currentTypes = detail.types.map((t) => t.type.name);
  const baseSpeed = detail.stats.find((entry) => entry.stat.name === 'speed')?.base_stat ?? null;
  const primaryInk = TYPE_INK[currentTypes[0]] ?? TYPE_INK.normal;
  // Token do tema (themes.css): acompanha o tema, ao contrário do TYPE_INK fixo.
  const typePaint = `var(--type-${currentTypes[0] ?? 'normal'})`;
  // Quadrúpedes e serpentiformes: a "altura" oficial é o comprimento do corpo (escala e nota abaixo dela). O shape é
  // da espécie: as formas alternativas (Alola, Mega...) herdam a regra.
  const lengthMeasured = isLengthMeasured(species?.shape?.name);
  const baseStats = detail.stats.map((s) => ({ name: s.stat.name, value: s.base_stat }));
  const totalStat = baseStats.reduce((sum, s) => sum + s.value, 0);
  const isAlternateForm = Boolean(currentFormName && baseFormName && currentFormName !== baseFormName);
  const displayName = formatFormName(detail.name);
  // Favorita-se a forma aberta quando ela existe na grade (Raticate de Alola); Megas e afins,
  // que só existem dentro da ficha, contam para o Pokémon que abriu a ficha.
  const favoriteName = gridEntries?.has(currentFormName) ? currentFormName : pokemonName;

  return (
    <div className="relative flex h-full flex-col overflow-y-auto bg-page" style={PAPER_BG}>
      {/*
        Cabeçalho fixo. No desktop gruda inteiro no topo. No celular (abaixo de sm) ele some do layout (`contents`):
        a barra de topo e as abas grudam sozinhas no scroll da ficha, e o bloco do título rola junto com o conteúdo.
      */}
      <header className="sticky top-0 z-20 border-b-[1.5px] border-ink bg-paper max-sm:contents" style={PAPER_BG}>
        <div className="sticky top-0 z-30 flex min-h-14 shrink-0 items-center gap-0.5 border-b border-line bg-surface px-1 pt-[env(safe-area-inset-top)] sm:hidden">
          <button type="button" onClick={onClose} aria-label="Fechar a ficha" className={MOBILE_ICON_BUTTON}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 truncate px-1 font-reading text-sm text-ink">
            <span className="font-semibold">{displayName}</span>
          </p>
          {onToggleFavorite && (
            <FavoriteButton
              name={favoriteName}
              label={formatFormName(favoriteName)}
              active={favorites?.has(favoriteName) ?? false}
              onToggle={onToggleFavorite}
              variant="bar"
            />
          )}
          <button
            type="button"
            onClick={toggleShiny}
            onPointerDown={preloadOtherColorNow}
            onFocus={preloadOtherColorNow}
            aria-pressed={shiny}
            aria-label="Shiny"
            className={`${MOBILE_ICON_BUTTON} ${shiny ? 'bg-secondary-icon/15 text-ochre-deep' : ''}`}
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </button>
          {genderDiff && (
            <button
              type="button"
              onClick={toggleFemale}
              aria-label={genderLabel}
              title={genderLabel}
              className={`${MOBILE_ICON_BUTTON} font-serif text-xl font-bold`}
              style={{ color: female ? 'var(--gender-female)' : 'var(--gender-male)' }}
            >
              <span aria-hidden="true">{female ? '♀' : '♂'}</span>
            </button>
          )}
          <button
            type="button"
            // Foco explícito: no toque (Safari) o botão não recebe foco, e é para ele que o foco volta ao fechar.
            onClick={(event) => {
              event.currentTarget.focus();
              setMoreOpen(true);
            }}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-label="Mais ações"
            className={MOBILE_ICON_BUTTON}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-x-4 gap-y-2 px-4 py-4 sm:flex-nowrap sm:gap-4 sm:px-5 sm:pb-3 sm:pt-4">
          {/* A mesma mancha do card da Pokédex (forma, giro e cor do sprite), no lugar do círculo. */}
          <div className="relative isolate flex h-[104px] w-[104px] shrink-0 items-center justify-center sm:h-24 sm:w-24">
            <span aria-hidden="true" className="blob absolute -z-10 h-[92%] aspect-[1.1]" style={blobStyle(detail.id, currentTypes[0])} />
            {shiny && (
              <Sparkles role="img" aria-label="Versão shiny" className="absolute -top-1 -right-1 w-5 h-5 text-secondary-icon md:drop-shadow-sm" />
            )}
            {female && (
              <span role="img" aria-label="Fêmea" className="absolute -left-1 -top-1 font-serif text-lg font-bold leading-none" style={{ color: 'var(--gender-female)' }}>♀</span>
            )}
            <div className="h-[84px] w-[84px] sm:h-20 sm:w-20">
              <HeroSprite
                key={detail.id}
                sources={heroSources}
                placeholder={thumbnailSpriteUrl(detail.id)}
                alt={displayName}
                onLoad={preloadOtherColorSoon}
                back={back}
                onFlip={toggleBack}
                onPreloadFlip={preloadFlipNow}
              />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            {/* O número na Pokédex e, só nas formas, a nota de que é uma forma alternativa (o mono fica no número). */}
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-reading text-xs text-brown">
              <span className="font-mono font-bold tabular-nums">{formatDexNumber(species?.id ?? detail.id)}</span>
              {isAlternateForm && (
                <>
                  <span aria-hidden="true">·</span>
                  Forma alternativa
                </>
              )}
            </p>
            <h2
              title={displayName}
              className="line-clamp-2 break-words font-serif text-[clamp(1.3rem,6.2vw,1.65rem)] font-black leading-tight tracking-tight text-ink sm:text-3xl"
            >
              {/* A pincelada na tinta do tipo, como nos títulos das seções do site. */}
              <span className="relative isolate">
                <BrushHighlight color={primaryInk.border} />
                {displayName}
              </span>
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {currentTypes.map((type) => <PokemonTypeBadge key={type} type={type} />)}
              {/* Formas num seletor junto aos tipos: em botões, um Pikachu ocupava três linhas da ficha. */}
              {forms.length > 0 && (
                <label className="ml-1 flex items-center gap-1.5">
                  <span className={LABEL}>Forma</span>
                  <select
                    value={currentFormName}
                    onChange={(event) => handleFormChange(event.target.value)}
                    className={`${FIELD} h-8 max-w-[14rem] px-2 text-xs`}
                  >
                    {[baseFormName, ...forms].map((form, index) => (
                      <option key={form} value={form}>{index === 0 ? 'Base' : formatFormName(form)}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {/* O indicador saiu dos cards da Pokédex: aqui fica a nota, só quando não há estatísticas. */}
            {smogonListed === false && <p className="mt-1.5 font-reading text-xs text-umber">Sem estatísticas de uso na Smogon</p>}
          </div>

          {/* Ações do desktop; no celular elas ficam na barra de topo e no menu "Mais ações". */}
          <div className="hidden items-center justify-end gap-2 sm:flex sm:shrink-0 sm:self-start">
            {onToggleFavorite && (
              <FavoriteButton
                name={favoriteName}
                label={formatFormName(favoriteName)}
                active={favorites?.has(favoriteName) ?? false}
                onToggle={onToggleFavorite}
                variant="header"
              />
            )}
            {onToggleTeam && gridEntries?.has(favoriteName) && (
              <TeamToggleButton entry={gridEntries.get(favoriteName)} team={team} onToggle={onToggleTeam} />
            )}
            {onToggleCompare && gridEntries?.has(favoriteName) && (
              <CompareToggleButton name={favoriteName} compared={compared} onToggle={onToggleCompare} />
            )}
            <button
              type="button"
              onClick={() => setSpritesOpen(true)}
              aria-label="Sprites"
              title="Sprites"
              className={`${ROUND_BUTTON} ${ROUND_IDLE} px-3 text-xs font-bold`}
            >
              <Images className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Sprites</span>
            </button>
            <button
              type="button"
              onClick={toggleShiny}
              onPointerEnter={preloadOtherColorNow}
              onPointerDown={preloadOtherColorNow}
              onFocus={preloadOtherColorNow}
              aria-pressed={shiny}
              title={shiny ? 'Ver cor normal' : 'Ver versão shiny'}
              className={`${ROUND_BUTTON} px-3 text-xs font-bold ${
                shiny ? 'border-paint-ochre bg-secondary-icon/15 text-ochre-deep shadow-[2px_2px_0_color-mix(in_srgb,var(--secondary-icon)_30%,transparent)]' : ROUND_IDLE
              }`}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Shiny</span>
            </button>
            {/* Só nos Pokémon com diferença visível entre os gêneros: o botão diz qual está na tela e troca para o outro. */}
            {genderDiff && (
              <button
                type="button"
                onClick={toggleFemale}
                aria-label={genderLabel}
                title={genderLabel}
                className={`${ROUND_BUTTON} ${ROUND_IDLE} px-3 text-xs font-bold`}
              >
                <span aria-hidden="true" className="font-serif text-base leading-none" style={{ color: female ? 'var(--gender-female)' : 'var(--gender-male)' }}>
                  {female ? '♀' : '♂'}
                </span>
                <span aria-hidden="true" className="hidden lg:inline">{female ? 'Fêmea' : 'Macho'}</span>
              </button>
            )}
            <PokemonCry criesUrl={detail.cries?.latest} pokemonId={detail.id} label={`Ouvir o cry de ${displayName}`} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className={`${ROUND_BUTTON} ${ROUND_IDLE} w-9`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* No celular a faixa de abas gruda logo abaixo da barra de topo (56px + a área segura do topo). */}
        <SheetTabs
          tabs={TABS}
          active={activeTab}
          onChange={handleTabChange}
          renderMark={(active) => <TabStroke active={active} />}
          className="max-sm:sticky max-sm:top-[calc(3.5rem+env(safe-area-inset-top))] max-sm:z-20 max-sm:border-b-[1.5px] max-sm:border-ink max-sm:bg-paper"
        />
      </header>

      <div className="flex-1 space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:space-y-5 sm:p-5">
        {/* ------------------------------------------------ Ficha de campo */}
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <SectionCard
                title="Atributos base"
                action={<span className="rounded-sm border border-ink/60 bg-olive-deep px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-accent-on">Total {totalStat}</span>}
              >
                <div className="space-y-2">
                  {baseStats.map((stat) => <StatBar key={stat.name} {...stat} />)}
                </div>
                <div className="border-t border-ink/10 pt-3">
                  <h4 className={`mb-2 ${LABEL}`}>
                    Habilidades
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.abilities.map((a) => (
                      <button
                        key={a.ability.name}
                        type="button"
                        onClick={() => openAbility(a.ability.name)}
                        className={`rounded-md border border-ink/20 bg-paper px-2.5 py-1 text-xs font-medium capitalize text-ink ${CLICKABLE}`}
                      >
                        {a.ability.name.replace(/-/g, ' ')}
                        {a.is_hidden && <span className="ml-1 text-xs font-bold text-umber">(oculta)</span>}
                      </button>
                    ))}
                  </div>
                </div>
                {species && (
                  <div className="border-t border-ink/10 pt-3">
                    <h4 className={`mb-2 ${LABEL}`}>
                      Criação
                    </h4>
                    <BreedingBasics species={species} />
                  </div>
                )}
              </SectionCard>

              {/* Coluna em flex: a escala estica até o fim do card, que tem a altura dos Atributos base ao lado. */}
              <SectionCard title="Altura e peso" className="flex flex-col">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 p-2.5 rounded-md bg-paper/80 border border-ink/10">
                    <div>
                      <span className="block text-xs font-semibold text-umber">Altura</span>
                      <span className="block text-xs font-bold text-ink">{formatHeight(detail.height / 10, preferences.units)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-md bg-paper/80 border border-ink/10">
                    <div>
                      <span className="block text-xs font-semibold text-umber">Peso</span>
                      <span className="text-xs font-bold text-ink">
                        {detail.weight
                          ? formatWeight(detail.weight / 10, preferences.units)
                          : 'Sem peso registrado'}
                      </span>
                    </div>
                  </div>
                </div>
                <HeightScale
                  measureM={detail.height / 10}
                  artworkUrl={`${SPRITES_BASE}/pokemon/other/official-artwork/${detail.id}.png`}
                  name={displayName}
                  color={typePaint}
                  lengthMeasured={lengthMeasured}
                />
              </SectionCard>
            </div>

            {species && (
              <SectionCard title="Dados da espécie">
                <SpeciesFacts
                  species={species}
                  formName={currentFormName}
                  formLabel={displayName}
                  gridGeneration={gridEntries?.get(currentFormName)?.generation}
                  isAlternateForm={isAlternateForm}
                />
                <BreedingPartners species={species} entries={gridEntries} onSelectPokemon={onSelectPokemon} />
              </SectionCard>
            )}

            {typeEffectiveness && (
              <SectionCard title="Fraquezas e resistências">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-3">
                    {EFFECTIVENESS_ROWS.weak.map((row) => (
                      <EffectivenessRow key={row.key} types={typeEffectiveness[row.key]} multiplier={row.multiplier} label={row.label} tone={row.tone} />
                    ))}
                  </div>
                  <div className="space-y-3">
                    {EFFECTIVENESS_ROWS.resist.map((row) => (
                      <EffectivenessRow key={row.key} types={typeEffectiveness[row.key]} multiplier={row.multiplier} label={row.label} tone={row.tone} />
                    ))}
                  </div>
                </div>
              </SectionCard>
            )}

            <SectionCard title="Evolução">
              {evolutionChain ? (
                <EvolutionTree
                  chain={evolutionChain}
                  currentSpecies={species?.name}
                  currentForm={detail.name}
                  currentFormId={detail.id}
                  onSelectPokemon={onSelectPokemon}
                />
              ) : (
                <p className="text-xs text-umber">Sem dados evolutivos.</p>
              )}
            </SectionCard>

            <PokemonEncounters pokemonId={detail.id} />
          </>
        )}

        {/* ------------------------------------------------ Competitivo */}
        {activeTab === 'competitive' && (
          <SectionCard
            title="Uso na Smogon"
            action={
              <select value={selectedSmogonTier} onChange={(e) => setSelectedSmogonTier(e.target.value)} className={FIELD}>
                {SMOGON_TIERS.map((tier) => <option key={tier.value} value={tier.value}>{tier.label}</option>)}
              </select>
            }
          >
            {smogonLoading ? (
              <BrushLoader label="Carregando o uso na Smogon..." className="py-8" />
            ) : smogon ? (
              <div className="space-y-4">
                <p className="font-reading text-sm text-ink-soft">
                  <strong className="font-mono tabular-nums text-ink">{formatPercent(smogon.usage_percent, 2)}</strong> dos times de{' '}
                  <span className="uppercase">{smogon.tier || selectedSmogonTier}</span> usam {smogon.name}, nos dados de {smogon.date}.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className={LABEL}>Spreads de EV</h4>
                    {spreads.length > 0 ? (
                      spreads.map(({ key, ...spread }, index) => <SpreadCard key={key} index={index} {...spread} />)
                    ) : (
                      <p className="text-xs text-umber">Nenhuma spread registrada.</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className={`mb-2 block ${LABEL}`}>Habilidades principais</span>
                      <div className="flex flex-wrap gap-1.5">
                        {topEntries(smogon.abilities, 3).map(([name, pct]) => (
                          <UsageChip key={name} name={name} pct={pct} onSelect={openAbility} />
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className={`mb-2 block ${LABEL}`}>Itens mais usados</span>
                      <div className="flex flex-wrap gap-1.5">
                        {topEntries(smogon.items, 3).map(([name, pct]) => <UsageChip key={name} name={name} pct={pct} />)}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <span className={`mb-2 block ${LABEL}`}>Golpes populares</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {topEntries(smogon.moves, 6).map(([name, pct]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => openMove(name)}
                        disabled={isSmogonPlaceholder(name)}
                        className={`flex items-center justify-between gap-3 p-2.5 text-left rounded-md border border-ink/12 bg-paper ${CLICKABLE}`}
                      >
                        <span className="text-xs font-bold text-ink">{name}</span>
                        <span className="flex items-center gap-2 w-1/3">
                          <span className="w-8 text-right text-xs font-bold text-umber">{formatPercent(pct, 0)}</span>
                          <span className="brush-bar-track block flex-1 !h-1.5">
                            <span className="brush-bar block bg-olive" style={{ width: `max(${Math.min(pct, 100)}%, 6px)` }} />
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="p-4 text-center text-xs text-brown rounded-md border border-ink/12 bg-paper">
                {smogonError
                  ? 'Não foi possível consultar a Smogon agora. Tente de novo em instantes.'
                  : isAlternateForm
                    ? `Sem dados da Smogon para ${displayName} neste tier. As estatísticas da forma base não valem para esta forma.`
                    : 'Sem dados da Smogon para este tier.'}
              </p>
            )}

            {/* Vale mesmo sem dados do Pokémon no tier: mostra onde ele se encaixaria. */}
            {gridEntries && baseSpeed != null && !smogonLoading && (
              <SpeedTierTable
                tier={selectedSmogonTier}
                pokemonName={detail.name}
                pokemonId={detail.id}
                baseSpeed={baseSpeed}
                ownSpreads={smogon?.spreads}
                entries={gridEntries}
                onSelectPokemon={onSelectPokemon}
              />
            )}
          </SectionCard>
        )}

        {/* ------------------------------------------------ Golpes */}
        {activeTab === 'moves' && (
          <SectionCard
            title="Golpes"
            action={
              <div className="flex flex-wrap items-center gap-2">
                {/* Só os jogos em que o Pokémon (ou a forma de origem) tem golpes, do mais novo ao mais antigo. */}
                <select
                  value={activeGame ?? ''}
                  onChange={(e) => setChosenGame(e.target.value)}
                  disabled={!learnMoves || moveGames.length === 0}
                  aria-label="Jogo dos golpes"
                  className={`${FIELD} disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {!learnMoves && <option value="">Carregando jogos...</option>}
                  {learnMoves && moveGames.length === 0 && <option value="">Sem golpes registrados</option>}
                  {moveGameGroups.map(({ generation, games }) => (
                    <optgroup key={generation} label={`Geração ${generation}`}>
                      {games.map((game) => <option key={game.value} value={game.value}>{game.label}</option>)}
                    </optgroup>
                  ))}
                </select>
                <label className="relative max-sm:basis-full">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-umber" aria-hidden="true" />
                  <input
                    type="search"
                    value={movesetSearch}
                    onChange={(e) => setMovesetSearch(e.target.value)}
                    placeholder="Buscar golpe..."
                    aria-label="Buscar golpe"
                    className={`${FIELD} pl-8 w-full min-w-0 sm:w-44 cursor-text font-medium`}
                  />
                </label>
              </div>
            }
          >
            <div className="flex flex-wrap gap-2">
              {learnMethods.map((method) => (
                <button
                  key={method.value}
                  type="button"
                  onClick={() => setLearnMethod(method.value)}
                  aria-pressed={activeLearnMethod === method.value}
                  className={`${PILL} px-3.5 ${activeLearnMethod === method.value ? PILL_ON : PILL_OFF}`}
                >
                  {method.label}
                </button>
              ))}
            </div>

            {activeLearnMethod === GMAX_METHOD.value && <GmaxMoveCard move={gmaxMove} formLabel={displayName} />}
            {activeLearnMethod === Z_METHOD.value && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {zMoves.map((move) => (
                  <SpecialMoveCard
                    key={move.name}
                    name={move.name}
                    type={move.type}
                    badge="Golpe Z"
                    effect={move.effect}
                    facts={[
                      ['Categoria', DAMAGE_CLASS_LABELS[move.category]],
                      ['Poder', move.power ?? '—'],
                      ['Golpe base', move.baseMove],
                      ['Cristal Z', move.crystal],
                    ]}
                  />
                ))}
              </div>
            )}
            {activeLearnMethod !== GMAX_METHOD.value && activeLearnMethod !== Z_METHOD.value && (
              <div className="overflow-x-auto rounded-md border border-ink/12 bg-paper">
                <table className="w-full text-left border-collapse">
                  <thead>
                    {/* O método já é o filtro: só "Por nível" precisa de uma coluna para dizer quando. */}
                    <tr className="border-b border-ink/15 bg-page font-reading text-xs font-bold text-sepia">
                      {byLevel && <th className="py-2.5 px-3">Nível</th>}
                      <th className="py-2.5 px-3">Nome</th>
                      <th className="py-2.5 px-3">Tipo</th>
                      <th className="py-2.5 px-3 max-sm:hidden">Categoria</th>
                      <th className="py-2.5 px-3 text-right">Poder</th>
                      <th className="py-2.5 px-3 text-right">Precisão</th>
                      <th className="py-2.5 px-3 text-right max-sm:hidden">PP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {movesetLoading ? (
                      <tr><td colSpan={moveColumns}><BrushLoader label="Carregando os golpes..." className="py-8" /></td></tr>
                    ) : visibleMoves.length === 0 ? (
                      <tr><td colSpan={moveColumns} className="py-8 text-center text-xs text-umber">Nenhum golpe para este filtro.</td></tr>
                    ) : (
                      visibleMoves.map((move) => (
                        <tr key={move.id} className="hover:bg-page/60 transition-colors">
                          {byLevel && (
                            <td className="whitespace-nowrap py-2.5 px-3 text-xs font-semibold text-umber">{move.level > 0 ? `Nv. ${move.level}` : 'Inicial'}</td>
                          )}
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => openMove(move.name)}
                              className={`${MOVE_NAME_BUTTON} text-left text-xs font-bold text-ink`}
                            >
                              {moveName(move.name)}
                            </button>
                          </td>
                          <td className="py-2.5 px-3"><PokemonTypeBadge type={move.type} /></td>
                          <td className="py-2.5 px-3 text-xs font-medium text-umber max-sm:hidden">{DAMAGE_CLASS_LABELS[move.damage_class] ?? move.damage_class}</td>
                          <td className="py-2.5 px-3 text-right text-xs font-bold text-ink">{move.power ?? '—'}</td>
                          <td className="py-2.5 px-3 text-right text-xs font-bold text-ink">{move.accuracy ? `${move.accuracy}%` : '—'}</td>
                          <td className="py-2.5 px-3 text-right text-xs font-bold text-ink max-sm:hidden">{move.pp ?? '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        )}

        {/* ------------------------------------------------ Builds */}
        {activeTab === 'builds' && (
          <SectionCard title="Builds da Smogon">
            <PokemonBuilds
              variety={variety}
              pokemonLabel={displayName}
              onOpenItem={openItem}
              onOpenAbility={openAbility}
              onOpenMove={openMove}
            />
          </SectionCard>
        )}
      </div>

      {infoEntry && <MoveAbilityModal kind={infoEntry.kind} name={infoEntry.name} onClose={closeInfo} />}
      {moreOpen && (
        <SheetMoreMenu
          onClose={() => setMoreOpen(false)}
          items={moreItems({
            entry: gridEntries?.get(favoriteName),
            name: favoriteName,
            team,
            compared,
            onToggleTeam,
            onToggleCompare,
            onOpenSprites: () => setSpritesOpen(true),
            cry,
          })}
        />
      )}
      {spritesOpen && (
        <GameSpritesModal
          sprites={detail.sprites}
          pokemonId={detail.id}
          name={displayName}
          number={species?.id ?? detail.id}
          initialShiny={shiny}
          onClose={() => setSpritesOpen(false)}
        />
      )}
    </div>
  );
}
