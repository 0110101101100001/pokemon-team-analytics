import { memo, useId, useMemo, useState } from 'react';
import { BookCheck, BookPlus, Search, Trash2 } from 'lucide-react';
import { PanelSection, SaveStatus, SMALL_BUTTON, Toggle } from './settingsUi';
import { usePreferenceSaver, usePreferences } from '../../preferences/usePreferences';
import { dexProgress } from '../../utils/dexProgress';
import { toggleRegistered } from '../../preferences/preferences';
import { searchProfiles } from '../../utils/profileSearch';
import { formatSlug } from '../../utils/filters';
import { thumbnailSpriteUrl } from '../../services/api';
import EmptyState from '../EmptyState';

// Resultados mostrados de uma vez na busca de registro.
const RESULTS_MAX = 8;

const percent = ({ done, total }) => (total ? Math.round((done / total) * 100) : 0);

function ProgressBar({ value }) {
  return (
    <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-ink/10">
      <span className="block h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
    </span>
  );
}

function Count({ label, part }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-ink-soft">{label}</span>
        <span className="font-mono tabular-nums text-ink"><span className="font-bold">{part.done}</span> de {part.total}</span>
      </p>
      <ProgressBar value={percent(part)} />
    </div>
  );
}

/**
 * Registrar à mão: busca por nome ou número (espécies e formas da grade) e um botão por resultado que põe ou tira o
 * Pokémon da dex. Funciona com o modo Pokédex ligado ou não.
 */
function RegisterPokemon({ pool, registered, onToggle }) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const registeredSet = useMemo(() => new Set(registered), [registered]);
  const results = useMemo(
    () => (query.trim() ? searchProfiles(pool, query).slice(0, RESULTS_MAX) : []),
    [pool, query],
  );

  return (
    <div>
      <label htmlFor={inputId} className="relative block">
        <span className="sr-only">Buscar Pokémon por nome ou número</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nome ou número (ex.: 25)"
          autoComplete="off"
          className="paper-field h-11 pl-9"
        />
      </label>
      {query.trim() && (
        results.length ? (
          <ul className="mt-2 divide-y divide-ink/10" aria-live="polite">
            {results.map((entry) => {
              const has = registeredSet.has(entry.name);
              const name = formatSlug(entry.name);
              return (
                <li key={entry.name} className="flex items-center gap-3 py-1.5">
                  <img src={thumbnailSpriteUrl(entry.id)} alt="" width={40} height={40} loading="lazy" decoding="async" className="h-10 w-10 shrink-0 object-contain [image-rendering:pixelated]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-sm font-bold text-ink">{name}</span>
                    <span className="font-mono text-[11px] text-ink-soft">Nº {String(entry.number).padStart(4, '0')}</span>
                  </span>
                  <button
                    type="button"
                    aria-pressed={has}
                    aria-label={has ? `Tirar ${name} da sua dex` : `Registrar ${name} na sua dex`}
                    onClick={() => onToggle(entry.name, !has)}
                    className={`${SMALL_BUTTON} min-h-11 shrink-0 border-[1.5px] ${
                      has ? 'border-accent-text bg-accent/15 text-ink hover:bg-accent/25' : 'border-ink/60 text-ink hover:bg-ink/5'
                    }`}
                  >
                    {has ? <BookCheck className="h-4 w-4" aria-hidden="true" /> : <BookPlus className="h-4 w-4" aria-hidden="true" />}
                    {has ? 'Registrado' : 'Registrar'}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState copy="dexSearch" className="py-6" />
        )
      )}
    </div>
  );
}

/**
 * Minha dex: liga o modo Pokédex (o botão de registrar em cada card da Pokédex), registra à mão pela busca, mostra o
 * progresso da living dex por espécies, formas e geração, e limpa a dex inteira depois de uma confirmação.
 */
function DexPanel({ pool }) {
  const { values } = usePreferences();
  const [status, save] = usePreferenceSaver();
  const [confirming, setConfirming] = useState(false);
  const registered = values.dex_registered;
  const progress = useMemo(() => dexProgress(pool, new Set(registered)), [pool, registered]);

  const toggle = (name, on) => {
    const next = toggleRegistered(registered, name, on);
    if (next) save({ dex_registered: next });
  };

  const clear = async () => {
    setConfirming(false);
    await save({ dex_registered: [] });
  };

  return (
    <div>
      <div className="mb-3 flex justify-end"><SaveStatus status={status} /></div>

      <PanelSection title="Modo Pokédex">
        <Toggle
          label="Registrar Pokémon pelos cards"
          description="Cada card da Pokédex ganha um botão para registrar o Pokémon na sua dex. Quem ainda não está registrado aparece a lápis."
          checked={values.dex_mode}
          onChange={(dex_mode) => save({ dex_mode })}
        />
      </PanelSection>

      <PanelSection title="Registrar um Pokémon" description="Busque pelo nome ou número e registre direto daqui, sem passar pela Pokédex.">
        <RegisterPokemon pool={pool} registered={registered} onToggle={toggle} />
      </PanelSection>

      <PanelSection title="Progresso" description="Espécies e formas regionais ou alternativas contam separado. Embaixo, as espécies de cada geração.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Count label="Espécies" part={progress.species} />
          <Count label="Formas" part={progress.forms} />
        </div>
        <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-3">
          {progress.generations.map((generation) => (
            <li key={generation.generation}>
              <Count label={`Geração ${generation.generation}`} part={generation} />
            </li>
          ))}
        </ul>
      </PanelSection>

      <PanelSection title="Limpar dex" description="Tira todos os Pokémon registrados. O modo Pokédex continua como está.">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm italic text-umber">Apagar os {registered.length} registros?</span>
            <button type="button" onClick={clear} className={`${SMALL_BUTTON} border-[1.5px] border-danger text-danger hover:bg-danger/10`}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Limpar dex
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={`${SMALL_BUTTON} text-ink-soft hover:text-ink`}>
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={registered.length === 0}
            className={`${SMALL_BUTTON} border-[1.5px] border-ink/60 text-ink hover:bg-ink/5 disabled:cursor-not-allowed`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Limpar dex
          </button>
        )}
      </PanelSection>
    </div>
  );
}

export default memo(DexPanel);
