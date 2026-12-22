import { memo, useMemo } from 'react';
import { X } from 'lucide-react';
import LocationFilter from '../LocationFilter';
import PokemonPicker from '../battle/PokemonPicker';
import { GAMES, gameById } from '../../data/games';
import { TYPE_NAMES } from '../../data/typeChart';
import { useTypeNames } from '../../i18n/typeLanguage';
import { thumbnailSpriteUrl } from '../../services/api';
import { FIXED_FILTERS, GENERATIONS, formatSlug } from '../../utils/filters';
import Hint from '../ui/Hint';

const GENERATION_NUMBERS = [...new Set(GAMES.map((game) => game.generation))];

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="paper-label">{label}</span>
      {children}
    </label>
  );
}

function Check({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 font-reading text-sm text-ink">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 cursor-pointer accent-accent" />
      {children}
    </label>
  );
}

/**
 * Quem entra na roleta de Pokémon: a Pokédex (nacional ou a regional de um jogo, com a área e o local), geração,
 * tipo, raridade e formas, mais os Pokémon escolhidos um a um. Com "Só os escolhidos", os filtros ficam de lado.
 */
function PokemonPoolPanel({ filters, onChange, chosen, onChoose, onUnchoose, onClearChosen, onlyChosen, onOnlyChosen, pokemonList }) {
  const { typeLabel } = useTypeNames();
  const game = filters.gameId ? gameById(filters.gameId) : null;
  const patch = (next) => onChange({ ...filters, ...next });
  // O LocationFilter fala a língua dos filtros da Pokédex: aqui só existe o de local.
  const locationFilters = useMemo(() => (filters.location ? [filters.location] : []), [filters.location]);

  return (
    <div className="space-y-5">
      <fieldset disabled={onlyChosen} className="space-y-3 disabled:opacity-60">
        <legend className="section-title">Filtros</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Pokédex">
            <select
              value={filters.gameId}
              onChange={(event) => patch({ gameId: event.target.value, dexSlug: '', location: null })}
              className="paper-field cursor-pointer"
            >
              <option value="">Nacional</option>
              {GENERATION_NUMBERS.map((generation) => (
                <optgroup key={generation} label={`Regional · geração ${generation}`}>
                  {GAMES.filter((entry) => entry.generation === generation).map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {game && game.dexes.length > 1 && (
            <Field label="Área da Pokédex">
              <Hint disabled={Boolean(filters.location)} content={filters.location ? 'Com um local escolhido, entram os Pokémon dele.' : null} className="w-full">
                <select
                  value={filters.dexSlug || game.dexes[0].slug}
                  onChange={(event) => patch({ dexSlug: event.target.value })}
                  disabled={Boolean(filters.location)}
                  className="paper-field cursor-pointer"
                >
                  {game.dexes.map((dex) => <option key={dex.slug} value={dex.slug}>{dex.label}</option>)}
                </select>
              </Hint>
            </Field>
          )}
          {game && (
            <div className="min-w-0 sm:col-span-2">
              <span className="paper-label">Rota ou local</span>
              <LocationFilter
                game={game}
                activeFilters={locationFilters}
                onAddFilter={(location) => patch({ location })}
                onRemoveFilter={() => patch({ location: null })}
              />
            </div>
          )}
          <Field label="Geração">
            <select value={filters.generation} onChange={(event) => patch({ generation: event.target.value })} className="paper-field cursor-pointer">
              <option value="">Todas</option>
              {GENERATIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Tipo">
            <select value={filters.type} onChange={(event) => patch({ type: event.target.value })} className="paper-field cursor-pointer">
              <option value="">Todos</option>
              {TYPE_NAMES.map((type) => <option key={type} value={type}>{typeLabel(type)}</option>)}
            </select>
          </Field>
          <Field label="Raridade">
            <select value={filters.rarity} onChange={(event) => patch({ rarity: event.target.value })} className="paper-field cursor-pointer">
              <option value="">Todas</option>
              {FIXED_FILTERS.rarity.map(({ value, option }) => <option key={value} value={value}>{option}</option>)}
            </select>
          </Field>
        </div>
        <Check checked={filters.includeForms} onChange={(includeForms) => patch({ includeForms })}>
          Incluir formas alternativas
        </Check>
        <Check checked={filters.fossil} onChange={(fossil) => patch({ fossil })}>
          Só fósseis
        </Check>
      </fieldset>

      <section aria-labelledby="roleta-escolhidos" className="space-y-3">
        <h3 id="roleta-escolhidos" className="section-title !mb-0">Pokémon escolhidos</h3>
        <PokemonPicker pool={pokemonList} onPick={onChoose} label="Pôr um Pokémon na roleta" placeholder="Nome ou número do Pokémon" />
        {chosen.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Escolhidos para a roleta">
            {chosen.map((entry) => (
              <li key={entry.id} className="flex items-center gap-1 rounded-sm border border-line-strong bg-surface py-0.5 pl-1 pr-0.5 font-reading text-sm text-ink">
                <img src={thumbnailSpriteUrl(entry.id)} alt="" width={28} height={28} loading="lazy" decoding="async" className="h-7 w-7 [image-rendering:pixelated]" />
                {formatSlug(entry.name)}
                <button
                  type="button"
                  onClick={() => onUnchoose(entry.id)}
                  aria-label={`Tirar ${formatSlug(entry.name)} da roleta`}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-ink-soft hover:bg-ink/10 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Check checked={onlyChosen} onChange={onOnlyChosen}>Só os escolhidos</Check>
          {chosen.length > 0 && (
            <button type="button" onClick={onClearChosen} className="btn-outline !min-h-9 !px-3 !py-1 !text-sm">Limpar escolhidos</button>
          )}
        </div>
      </section>
    </div>
  );
}

export default memo(PokemonPoolPanel);
