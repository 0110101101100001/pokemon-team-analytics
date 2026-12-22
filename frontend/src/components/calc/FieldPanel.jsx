import { memo, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { PRIMAL_WEATHERS, TERRAINS, WEATHERS } from '../../data/battleModifiers';
import { FOREVER, MAX_DURATION, turnsLeft, withTimer, withoutTimer } from '../../utils/durations';
import { formatSlug } from '../../utils/filters';
import Hint from '../ui/Hint';

const weatherLabel = (value) => WEATHERS.find((weather) => weather.value === value)?.label ?? value;
const terrainLabel = (value) => TERRAINS.find((terrain) => terrain.value === value)?.label ?? value;

const ROOMS = [
  { key: 'magicRoom', label: 'Magic Room', hint: 'Desliga os itens' },
  { key: 'wonderRoom', label: 'Wonder Room', hint: 'Troca Def e DefE' },
  { key: 'gravity', label: 'Gravity', hint: 'Todos no chão' },
  { key: 'trickRoom', label: 'Trick Room', hint: 'O mais lento age primeiro' },
];

const SIDE_TOGGLES = [
  { key: 'stealthRock', label: 'Stealth Rock' },
  { key: 'steelsurge', label: 'Steelsurge' },
  { key: 'stickyWeb', label: 'Sticky Web' },
  { key: 'reflect', label: 'Reflect' },
  { key: 'lightScreen', label: 'Light Screen' },
  { key: 'auroraVeil', label: 'Aurora Veil' },
  { key: 'tailwind', label: 'Tailwind' },
  { key: 'protect', label: 'Protect' },
  { key: 'leechSeed', label: 'Leech Seed' },
];

// Efeitos de um aliado em duplas, por lado. Follow Me não muda a conta: só fica marcado.
const DOUBLES_TOGGLES = [
  { key: 'helpingHand', label: 'Helping Hand', hint: 'O aliado deste lado usou Helping Hand: golpe ×1,5' },
  { key: 'battery', label: 'Battery', hint: 'Aliado com Battery: golpes especiais ×1,3' },
  { key: 'powerSpot', label: 'Power Spot', hint: 'Aliado com Power Spot: golpes ×1,3' },
  { key: 'flowerGift', label: 'Flower Gift', hint: 'Aliado com Flower Gift no sol: Atk e DefE ×1,5' },
  { key: 'friendGuard', label: 'Friend Guard', hint: 'Aliado com Friend Guard: dano recebido ×0,75' },
  { key: 'followMe', label: 'Follow Me', hint: 'Follow Me ou Rage Powder puxa os golpes de alvo único. Não muda a conta' },
];
const DOUBLES_KEYS = new Set(DOUBLES_TOGGLES.map(({ key }) => key));

const RUIN = [
  { key: 'sword', label: 'Sword of Ruin', hint: 'Def de todos ×0,75, menos a do dono' },
  { key: 'beads', label: 'Beads of Ruin', hint: 'DefE de todos ×0,75, menos a do dono' },
  { key: 'tablets', label: 'Tablets of Ruin', hint: 'Atk de todos ×0,75, menos o do dono' },
  { key: 'vessel', label: 'Vessel of Ruin', hint: 'AtqE de todos ×0,75, menos o do dono' },
];

const SELECT = 'paper-field h-9 min-w-0 cursor-pointer px-2 text-[13px]';

// O que o último turno mudou pisca uma vez em aguada ocre (`flash.keys`; `flash.token` reinicia a animação).
const flashClass = (flash, key) => (flash?.keys.includes(key) ? 'animate-ink-flash motion-reduce:animate-none' : '');
const flashKey = (flash, key) => (flash?.keys.includes(key) ? `${key}-${flash.token}` : key);

/** Botão liga/desliga do campo. `title`: a explicação do efeito, no mouse, no foco ou segurando o dedo (Hint). */
function Chip({ pressed, onToggle, title, flashing = '', children }) {
  return (
    <Hint action content={title}>
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`h-7 cursor-pointer rounded-sm border px-2.5 font-serif text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${flashing} ${
        pressed ? 'border-accent-text bg-accent-text text-surface' : 'border-muted/25 bg-surface/70 text-muted hover:border-muted/50'
      }`}
    >
      {children}
    </button>
    </Hint>
  );
}

const TURN_OPTIONS = Array.from({ length: MAX_DURATION }, (_, index) => index + 1);

/** Turnos que faltam de um efeito, editáveis; ∞ = sem prazo. Some quando o efeito não está em campo. */
function TurnsSelect({ label, turns, pressed = false, onChange }) {
  if (turns == null) return null;
  return (
    <select
      value={turns}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={`Turnos restantes de ${label}`}
      title="Turnos que faltam, contando este"
      className={`shrink-0 cursor-pointer rounded-sm font-reading text-xs font-bold tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt ${
        pressed ? 'h-7 border border-accent-text bg-surface px-0.5 text-danger' : 'h-5 bg-transparent text-muted'
      }`}
    >
      {TURN_OPTIONS.map((count) => <option key={count} value={count}>{count}t</option>)}
      <option value={FOREVER}>∞</option>
    </select>
  );
}

function SideConditions({ index, title, conditions, timed, flash, doubles, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-hand text-base leading-none text-ink-soft">{title}</legend>
      <div className="flex flex-wrap gap-1">
        {doubles && DOUBLES_TOGGLES.map(({ key, label, hint }) => (
          <Chip key={key} pressed={conditions[key]} title={hint} onToggle={() => onChange({ [key]: !conditions[key] })}>
            {label}
          </Chip>
        ))}
        {SIDE_TOGGLES.map(({ key, label }) => (
          <span key={flashKey(flash, `${index}:${key}`)} className="inline-flex gap-px">
            <Chip
              pressed={conditions[key]}
              flashing={flashClass(flash, `${index}:${key}`)}
              onToggle={() => onChange({ [key]: !conditions[key], timers: withoutTimer(conditions.timers, key) })}
            >
              {label}
            </Chip>
            <TurnsSelect
              pressed
              label={`${label} (${title})`}
              turns={turnsLeft(timed, key)}
              onChange={(turns) => onChange({ timers: withTimer(timed, key, turns).timers })}
            />
          </span>
        ))}
        {conditions.gmaxDamage && (
          <Chip
            key={flashKey(flash, `${index}:gmaxDamage`)}
            pressed
            title="Tirar este efeito do campo"
            flashing={flashClass(flash, `${index}:gmaxDamage`)}
            onToggle={() => onChange({ gmaxDamage: null })}
          >
            {formatSlug(conditions.gmaxDamage.slug).replace('G Max', 'G-Max')} · {conditions.gmaxDamage.turns}t
          </Chip>
        )}
        <label
          key={flashKey(flash, `${index}:spikes`)}
          className={`flex h-7 items-center gap-1 rounded-sm border border-muted/25 bg-surface/70 pl-2.5 pr-1 font-serif text-xs font-semibold text-muted ${flashClass(flash, `${index}:spikes`)}`}
        >
          Spikes
          <select
            value={conditions.spikes}
            onChange={(e) => onChange({ spikes: Number(e.target.value) })}
            className="h-5 cursor-pointer rounded-sm bg-transparent font-reading tabular-nums text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            {[0, 1, 2, 3].map((layers) => <option key={layers} value={layers}>{layers}</option>)}
          </select>
        </label>
        <label
          key={flashKey(flash, `${index}:toxicSpikes`)}
          className={`flex h-7 items-center gap-1 rounded-sm border border-muted/25 bg-surface/70 pl-2.5 pr-1 font-serif text-xs font-semibold text-muted ${flashClass(flash, `${index}:toxicSpikes`)}`}
        >
          Toxic Spikes
          <select
            value={conditions.toxicSpikes}
            onChange={(e) => onChange({ toxicSpikes: Number(e.target.value) })}
            className="h-5 cursor-pointer rounded-sm bg-transparent font-reading tabular-nums text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
          >
            {[0, 1, 2].map((layers) => <option key={layers} value={layers}>{layers}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

// Salas ligadas e condições ativas dos dois lados (hazards, telas, camadas de Spikes contam como uma).
const isActive = (value) => value === true || (typeof value === 'number' && value > 0) || (value && typeof value === 'object' && 'slug' in value);
function countActive(field) {
  const doubles = field.gameType === 'doubles';
  const rooms = ROOMS.filter(({ key }) => field[key]).length;
  const ruin = doubles ? RUIN.filter(({ key }) => field.ruin?.[key]).length : 0;
  const sides = field.sides.reduce(
    (total, side) => total + Object.entries(side)
      .filter(([key, value]) => key !== 'timers' && (doubles || !DOUBLES_KEYS.has(key)) && isActive(value)).length,
    0,
  );
  return rooms + ruin + sides;
}

/** Dois botões em que um fica ligado: Simples | Duplas, Smogon | Champions. */
function Segmented({ label, value, options, onChange }) {
  return (
    <div className="min-w-0" role="group" aria-label={label}>
      <span className="mb-0.5 flex h-5 items-end font-hand text-base leading-none text-muted">{label}</span>
      <div className="flex gap-1">
        {options.map((option) => (
          <Chip key={option.value} pressed={value === option.value} title={option.hint} onToggle={() => onChange(option.value)}>
            {option.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

const GAME_TYPES = [
  { value: 'singles', label: 'Simples' },
  { value: 'doubles', label: 'Duplas', hint: 'Golpes em dois alvos perdem 25% e os efeitos de aliado aparecem' },
];
const RULESETS = [
  { value: 'smogon', label: 'Smogon', hint: 'Mecânicas de Scarlet e Violet' },
  { value: 'champions', label: 'Champions', hint: 'Mecânicas do Pokémon Champions, com as Megas novas' },
];

/**
 * Campo de batalha: clima, terreno, salas e as condições de cada lado.
 * `autoWeather` e `autoTerrain` vêm das habilidades (Drought, Electric Surge…); `weatherSuppressor` é a
 * Cloud Nine ou Air Lock em campo. Todos são avisados embaixo do campo.
 */
function FieldPanel({ field, battleField, rawWeather, autoWeather, autoTerrain, weatherSuppressor, sideTitles, flash, onChange, onSideChange }) {
  const id = useId();
  // Com Cloud Nine o clima segue contando, por isso o prazo é o do clima que existe.
  const timed = { ...battleField, weather: rawWeather };
  const setTurns = (key) => (turns) => onChange({ timers: withTimer(timed, key, turns).timers });
  const setValue = (key, value) => onChange({ [key]: value, timers: withoutTimer(field.timers, key) });
  const activeEffects = countActive(field);
  const doubles = field.gameType === 'doubles';

  return (
    <section className="paper-card space-y-3 p-4" aria-label="Campo de batalha">
      <h2 className="font-serif text-lg font-bold leading-none text-ink">Campo de batalha</h2>

      <div className="grid grid-cols-2 gap-2">
        <Segmented label="Batalha" value={field.gameType} options={GAME_TYPES} onChange={(gameType) => onChange({ gameType })} />
        <Segmented label="Mecânicas" value={field.ruleset} options={RULESETS} onChange={(ruleset) => onChange({ ruleset })} />
      </div>
      {doubles && (
        <div className="flex flex-wrap gap-1">
          <Chip
            pressed={field.spread}
            title="Golpes como Heat Wave e Earthquake acertam os dois alvos e perdem 25%. Desligado, só um alvo sobrou"
            onToggle={() => onChange({ spread: !field.spread })}
          >
            Acerta os dois
          </Chip>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div key={flashKey(flash, 'weather')} className={`min-w-0 rounded-sm ${flashClass(flash, 'weather')}`}>
          <div className="mb-0.5 flex h-5 items-end justify-between gap-1">
            <label htmlFor={`${id}-clima`} className="font-hand text-base leading-none text-muted">Clima</label>
            <TurnsSelect label="Clima" turns={turnsLeft(timed, 'weather')} onChange={setTurns('weather')} />
          </div>
          <select id={`${id}-clima`} value={field.weather} onChange={(e) => setValue('weather', e.target.value)} className={`${SELECT} w-full`}>
            {field.weather === 'none' && <option value="none">Clima encerrado</option>}
            {WEATHERS.map((weather) => <option key={weather.value} value={weather.value}>{weather.label}</option>)}
          </select>
        </div>
        <div key={flashKey(flash, 'terrain')} className={`min-w-0 rounded-sm ${flashClass(flash, 'terrain')}`}>
          <div className="mb-0.5 flex h-5 items-end justify-between gap-1">
            <label htmlFor={`${id}-terreno`} className="font-hand text-base leading-none text-muted">Terreno</label>
            <TurnsSelect label="Terreno" turns={turnsLeft(timed, 'terrain')} onChange={setTurns('terrain')} />
          </div>
          <select id={`${id}-terreno`} value={field.terrain} onChange={(e) => setValue('terrain', e.target.value)} className={`${SELECT} w-full`}>
            {(autoTerrain || field.terrain === 'none') && <option value="none">Terreno encerrado</option>}
            {TERRAINS.map((terrain) => <option key={terrain.value} value={terrain.value}>{terrain.label}</option>)}
          </select>
        </div>
      </div>

      {weatherSuppressor ? (
        <p className="font-reading text-sm leading-snug text-accent-text">
          Sem clima: {formatSlug(weatherSuppressor)} anula qualquer clima em campo
        </p>
      ) : autoWeather && (!field.weather || PRIMAL_WEATHERS.has(autoWeather.value)) && (
        <p className="font-reading text-sm leading-snug text-accent-text">
          Clima em campo: {weatherLabel(autoWeather.value)}, trazido por {formatSlug(autoWeather.ability)}
          {field.weather && field.weather !== 'none' && field.weather !== autoWeather.value ? ' (clima primal: não pode ser trocado)' : ''}
        </p>
      )}
      {autoTerrain && !field.terrain && (
        <p className="font-reading text-sm leading-snug text-accent-text">
          Terreno em campo: {terrainLabel(autoTerrain.value)}, trazido por {formatSlug(autoTerrain.ability)}
        </p>
      )}

      {/* Salas e as condições de cada lado (~25 botões): recolhidas por padrão, com quantas estão ligadas no resumo. */}
      <details className="group" open={activeEffects > 0 || undefined}>
        <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 font-hand text-base leading-none text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt [&::-webkit-details-marker]:hidden">
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          Salas, hazards e telas
          {activeEffects > 0 && <span className="font-reading text-xs tabular-nums text-ink">({activeEffects} {activeEffects === 1 ? 'ativo' : 'ativos'})</span>}
        </summary>
        <div className="mt-2 space-y-4">
          {doubles && (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 font-hand text-base leading-none text-ink-soft">Aliado com</legend>
              <div className="flex flex-wrap gap-1">
                {RUIN.map(({ key, label, hint }) => (
                  <Chip key={key} pressed={Boolean(field.ruin?.[key])} title={hint} onToggle={() => onChange({ ruin: { ...field.ruin, [key]: !field.ruin?.[key] } })}>
                    {label}
                  </Chip>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap gap-1">
            {ROOMS.map(({ key, label, hint }) => (
              <span key={flashKey(flash, key)} className="inline-flex gap-px">
                <Chip pressed={field[key]} flashing={flashClass(flash, key)} onToggle={() => setValue(key, !field[key])} title={hint}>
                  {label}
                </Chip>
                <TurnsSelect pressed label={label} turns={turnsLeft(timed, key)} onChange={setTurns(key)} />
              </span>
            ))}
          </div>

          {/* Lado a lado só no sm (celular deitado), onde o campo ocupa a largura toda; nas colunas, um embaixo do outro. */}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
            {sideTitles.map((title, index) => (
              <SideConditions
                key={title}
                index={index}
                title={title}
                conditions={field.sides[index]}
                timed={battleField.sides[index]}
                flash={flash}
                doubles={doubles}
                onChange={(changes) => onSideChange(index, changes)}
              />
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}

export default memo(FieldPanel);
