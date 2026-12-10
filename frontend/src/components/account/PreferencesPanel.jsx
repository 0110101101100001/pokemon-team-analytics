import { memo, useEffect, useId, useState } from 'react';
import { ChoiceGroup, PanelSection, SaveStatus, Toggle } from './settingsUi';
import {
  COMPARE_VIEWS, DAMAGE_DISPLAYS, FORMATS, GRID_SPRITE_STYLES, LEVELS, SHEET_TABS, SPREADS, SPRITE_STYLES, UNIT_SYSTEMS,
} from '../../preferences/preferences';
import { MOVE_GAMES, groupByGeneration } from '../../utils/moveGames';
import { useDataSaver } from '../../hooks/useDataSaver';
import { useActiveTheme } from '../../theme/activeTheme';
import { spriteStyleInTheme } from '../../theme/themes';
import { GAMES } from '../../data/games';
import { SORTS, VIEWS } from '../../utils/pokedexView';
import { SINGLES_TIERS } from '../../utils/tiers';
import { usePreferenceSaver, usePreferences } from '../../preferences/usePreferences';
import { SECTIONS } from '../../navigation/sections';
import { fetchTrainers, subscribeTrainers } from '../../services/trainers';
import { gamesOf } from '../../utils/trainers';
import { setEffectTranslationDefault, useEffectTranslationDefault } from '../../hooks/useEffectTranslation';
import { HEIGHT_MODES, setHeightMode, useHeightMode } from '../../hooks/useHeightMode';
import { setFormsByGeneration, useFormsByGeneration } from '../../hooks/useFormsByGeneration';
import { setTypeLanguage, useTypeLanguage } from '../../i18n/typeLanguage';

const LEVEL_OPTIONS = LEVELS.map((level) => ({ value: level, label: `Nível ${level}` }));
const HOME_OPTIONS = SECTIONS.filter((section) => section.homeOption !== false).map((section) => ({ value: section.path, label: section.label }));
// '' no select = null na conta: a Pokédex lembra a última escolha deste navegador.
const VIEW_OPTIONS = [{ value: '', label: 'A última usada' }, ...VIEWS];
// Jogos da aba Golpes, por geração. Pokémon Champions fica de fora: lá os golpes vêm só por "train", que a aba não lista.
const MOVE_GAME_GROUPS = groupByGeneration(MOVE_GAMES.filter((game) => game.value !== 'champions'));

const TYPE_LANGUAGES = [
  { value: 'pt', label: 'PT-BR' },
  { value: 'en', label: 'Inglês' },
];
const TEXT_LANGUAGES = [
  { value: 'en', label: 'Original em inglês' },
  { value: 'pt', label: 'PT-BR (IA)' },
];

/** Select da página de Preferências, com rótulo e nota embaixo. */
function SelectField({ label, note, value, onChange, children }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="paper-field h-10 w-full px-2 text-sm">
        {children}
      </select>
      {note && <p className="mt-1 text-xs text-umber">{note}</p>}
    </div>
  );
}

// Jogos da Liga, da mesma lista que o filtro da seção usa (guardada no navegador e conferida com o banco).
function useLeagueGames() {
  const [games, setGames] = useState(null);
  useEffect(() => {
    let active = true;
    fetchTrainers()
      .then((trainers) => active && setGames(gamesOf(trainers)))
      .catch(() => active && setGames([]));
    const unsubscribe = subscribeTrainers((trainers) => setGames(gamesOf(trainers)));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  return games;
}

/** Preferências de uso: valem na hora e ficam na conta (user_settings). */
function PreferencesPanel() {
  const { values } = usePreferences();
  const [status, save] = usePreferenceSaver();
  const games = useLeagueGames();
  const translationDefault = useEffectTranslationDefault();
  const heightMode = useHeightMode();
  const formsByGeneration = useFormsByGeneration();
  const typeLanguage = useTypeLanguage();
  const dataSaver = useDataSaver();
  // O tema Pokémon Day só usa pixel art: o estilo escolhido fica guardado e volta nos outros temas.
  const theme = useActiveTheme();
  const heroLimited = spriteStyleInTheme(values.sprite_style, theme, 'hero') !== values.sprite_style;
  const gridLimited = spriteStyleInTheme(values.grid_sprite_style, theme, 'grid') !== values.grid_sprite_style;
  const gameId = useId();
  const homeId = useId();

  return (
    <div>
      <div className="mb-3 flex justify-end"><SaveStatus status={status} /></div>

      <PanelSection title="Batalha" description="O ponto de partida da ficha e da calculadora. Você ainda pode trocar em cada tela.">
        <div className="space-y-4">
          <ChoiceGroup
            label="Formato padrão"
            options={FORMATS}
            value={values.default_format}
            onChange={(default_format) => save({ default_format })}
          />
          <p className="-mt-2 text-xs text-umber">
            Abre a ficha nas builds desse formato. O uso da Smogon de VGC e Doubles vem do Doubles OU, o único em dupla nos dados mensais.
          </p>
          <ChoiceGroup
            label="Nível dos Pokémon novos na calculadora e no time"
            options={LEVEL_OPTIONS}
            value={values.default_level}
            onChange={(default_level) => save({ default_level })}
          />
          <div>
            <ChoiceGroup
              label="EVs dos Pokémon novos na calculadora e no time"
              options={SPREADS}
              value={values.default_spread}
              onChange={(default_spread) => save({ default_spread })}
            />
            <p className="mt-1.5 text-xs text-umber">
              {SPREADS.find((option) => option.value === values.default_spread)?.hint} Pokémon vindos de um time ou build mantêm o set deles.
            </p>
          </div>
          <ChoiceGroup
            label="Resultado do dano"
            options={DAMAGE_DISPLAYS}
            value={values.damage_display}
            onChange={(damage_display) => save({ damage_display })}
          />
        </div>
      </PanelSection>

      <PanelSection title="Ficha" description="Como a ficha do Pokémon abre.">
        <div className="space-y-4">
          <ChoiceGroup
            label="Aba inicial"
            options={SHEET_TABS}
            value={values.sheet_tab}
            onChange={(sheet_tab) => save({ sheet_tab })}
          />
          <div className="sm:max-w-sm">
            <SelectField
              label="Jogo da aba Golpes"
              note="Se o Pokémon não estiver nesse jogo, a aba abre no mais recente em que ele está. O seletor da ficha continua trocando."
              value={values.moves_game ?? ''}
              onChange={(game) => save({ moves_game: game || null })}
            >
              <option value="">O mais recente do Pokémon</option>
              {MOVE_GAME_GROUPS.map(({ generation, games }) => (
                <optgroup key={generation} label={`Geração ${generation}`}>
                  {games.map((game) => <option key={game.value} value={game.value}>{game.label}</option>)}
                </optgroup>
              ))}
            </SelectField>
          </div>
          <ChoiceGroup
            label="Altura e peso"
            options={UNIT_SYSTEMS}
            value={values.units}
            onChange={(units) => save({ units })}
          />
          <div>
            <ChoiceGroup
              label="Escala de altura"
              options={HEIGHT_MODES}
              value={heightMode}
              onChange={setHeightMode}
            />
            <p className="mt-1.5 text-xs text-umber">
              {heightMode === 'accurate'
                ? 'A altura em pé, tirada dos modelos 3D pelo PokéSprites. Serpentiformes e quadrúpedes deixam de usar o comprimento do corpo.'
                : 'A medida oficial da Pokédex, que em serpentiformes e quadrúpedes é o comprimento do corpo.'}
              {' '}Fica salva neste navegador.
            </p>
          </div>
        </div>
      </PanelSection>

      <PanelSection title="Sprites" description="Como o Pokémon aparece no alto da ficha.">
        <div className="space-y-4">
          <div>
            <ChoiceGroup
              label="Estilo"
              options={SPRITE_STYLES}
              value={values.sprite_style}
              onChange={(sprite_style) => save({ sprite_style })}
            />
            <p className="mt-1.5 text-xs text-umber">
              {dataSaver
                ? 'A economia de dados está ligada (Aparência → Movimento e dados): a ficha abre no 2D parado.'
                : heroLimited
                ? 'O tema Pokémon Day usa só pixel art: a ficha abre no 2D animado. Nos outros temas, vale o estilo escolhido.'
                : SPRITE_STYLES.find((option) => option.value === values.sprite_style)?.hint}
            </p>
          </div>
          <Toggle
            label="Abrir em shiny"
            description="A ficha já começa com a coloração shiny; o botão da ficha continua alternando."
            checked={values.shiny_sprites}
            onChange={(shiny_sprites) => save({ shiny_sprites })}
          />
          <Toggle
            label="Abrir na fêmea"
            description="Nos Pokémon em que a fêmea tem outro visual (Pikachu, Hippowdon, Meowstic...), a ficha já começa nela; o botão da ficha continua alternando."
            checked={values.female_sprites}
            onChange={(female_sprites) => save({ female_sprites })}
          />
        </div>
      </PanelSection>

      <PanelSection title="Pokédex">
        <div className="mb-4">
          <ChoiceGroup
            label="Sprite da grade"
            options={GRID_SPRITE_STYLES}
            value={values.grid_sprite_style}
            onChange={(grid_sprite_style) => save({ grid_sprite_style })}
          />
          <p className="mt-1.5 text-xs text-umber">
            {dataSaver
              ? 'A economia de dados está ligada (Aparência → Movimento e dados): a grade usa a pixel art.'
              : gridLimited
              ? 'O tema Pokémon Day usa só pixel art nos cards. Nos outros temas, vale o estilo escolhido.'
              : GRID_SPRITE_STYLES.find((option) => option.value === values.grid_sprite_style)?.hint}
          </p>
        </div>
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Ordem ao abrir"
            note="Um link com a ordem no endereço continua valendo."
            value={values.pokedex_sort ?? ''}
            onChange={(sort) => save({ pokedex_sort: sort || null })}
          >
            <option value="">A última usada</option>
            {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </SelectField>
          <SelectField
            label="Abrir na"
            note="A Regional abre na Pokédex do jogo escolhido."
            value={values.default_dex_game ?? ''}
            onChange={(game) => save({ default_dex_game: game || null })}
          >
            <option value="">Pokédex Nacional</option>
            {GAMES.map((game) => <option key={game.id} value={game.id}>Regional: {game.label}</option>)}
          </SelectField>
        </div>
        <div className="mb-4">
          <ChoiceGroup
            label="Modo ao abrir"
            options={VIEW_OPTIONS}
            value={values.pokedex_view ?? ''}
            onChange={(view) => save({ pokedex_view: view || null })}
          />
        </div>
        <Toggle
          label="Mostrar formas alternativas"
          description="Desligado, a Pokédex mostra só as 1025 espécies, sem formas regionais e alternativas. Elas continuam na ficha de cada Pokémon."
          checked={values.show_forms}
          onChange={(show_forms) => save({ show_forms })}
        />
        {values.show_forms && (
          <div className="mt-4">
            <Toggle
              label="Formas regionais na geração delas"
              description="O Rattata de Alola aparece em Alola, o Meowth de Galar em Galar, em vez de logo depois da espécie. Vale para a Pokédex Nacional e fica salvo neste navegador."
              checked={formsByGeneration}
              onChange={setFormsByGeneration}
            />
          </div>
        )}
      </PanelSection>

      <PanelSection title="Comparar">
        <div className="mb-4 sm:w-64">
          <SelectField label="Tier da Smogon" value={values.compare_tier} onChange={(compare_tier) => save({ compare_tier })}>
            {SINGLES_TIERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </SelectField>
        </div>
        <ChoiceGroup
          label="Atributos base"
          options={COMPARE_VIEWS}
          value={values.compare_view}
          onChange={(compare_view) => save({ compare_view })}
        />
        <p className="mt-1.5 text-xs text-umber">
          {values.compare_view === 'hexagon'
            ? 'Um hexágono com todos os Pokémon sobrepostos, e os números em uma tabela ao lado.'
            : 'Uma barra por Pokémon em cada atributo.'}
        </p>
      </PanelSection>

      <PanelSection title="Idioma" description="Estas escolhas ficam salvas neste navegador.">
        <div className="space-y-4">
          <div>
            <ChoiceGroup
              label="Nomes dos tipos"
              options={TYPE_LANGUAGES}
              value={typeLanguage}
              onChange={setTypeLanguage}
            />
            <p className="mt-1.5 text-xs text-umber">
              {typeLanguage === 'pt' ? 'Fogo, Água, Planta...' : 'Fire, Water, Grass...'} Vale para o site inteiro: cards, ficha,
              filtros, calculadora e tabela de tipos.
            </p>
          </div>
          <div>
            <ChoiceGroup
              label="Efeitos e descrições"
              options={TEXT_LANGUAGES}
              value={translationDefault ? 'pt' : 'en'}
              onChange={(language) => setEffectTranslationDefault(language === 'pt')}
            />
            <p className="mt-1.5 text-xs text-umber">
              Os textos da PokéAPI sobre golpes, habilidades e itens. A tradução para o português foi feita por IA a partir
              do texto em inglês. O botão ao lado de cada texto troca o idioma até você fechar a aba.
            </p>
          </div>
        </div>
      </PanelSection>

      <PanelSection title="Navegação">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={homeId} className="mb-1.5 block text-sm font-semibold text-ink">Página inicial</label>
            <select
              id={homeId}
              value={values.home_section}
              onChange={(event) => save({ home_section: event.target.value })}
              className="paper-field h-10 w-full px-2 text-sm"
            >
              {HOME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-umber">Vale quando você abre o site sem uma seção no endereço.</p>
          </div>
          <div>
            <label htmlFor={gameId} className="mb-1.5 block text-sm font-semibold text-ink">Jogo padrão da Liga</label>
            <select
              id={gameId}
              value={values.default_league_game ?? ''}
              onChange={(event) => save({ default_league_game: event.target.value || null })}
              disabled={games === null}
              className="paper-field h-10 w-full px-2 text-sm disabled:opacity-60"
            >
              <option value="">Todos os jogos</option>
              {/* Um jogo salvo que saiu da lista continua visível, para não sumir em silêncio. */}
              {values.default_league_game && games && !games.includes(values.default_league_game) && (
                <option value={values.default_league_game}>{values.default_league_game}</option>
              )}
              {(games ?? []).map((game) => <option key={game} value={game}>{game}</option>)}
            </select>
            <p className="mt-1 text-xs text-umber">A seção Liga já abre filtrada por esse jogo.</p>
          </div>
        </div>
      </PanelSection>
    </div>
  );
}

export default memo(PreferencesPanel);
