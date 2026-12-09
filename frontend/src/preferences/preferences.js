/*
  Preferências de uso da conta (user_settings), em um estado só para a página, como o tema: qualquer tela lê com
  usePreferences() sem receber props. Visitante usa sempre os padrões. Uma escolha vale na hora e é gravada; se a
  gravação falhar, volta ao último valor confirmado.
*/

export const FORMATS = [
  { value: 'ou', label: 'OU (Singles)' },
  { value: 'vgc', label: 'VGC' },
  { value: 'doubles', label: 'Doubles OU' },
];
// Aba de uso da Smogon na ficha: o banco não tem uso de VGC, e o Doubles OU é o mais próximo.
export const FORMAT_STATS_TIER = { ou: 'gen9ou', vgc: 'gen9doublesou', doubles: 'gen9doublesou' };
// Formatos de build (gen9.json) que vão para o começo da lista na ficha.
export const FORMAT_BUILD_TIERS = { ou: ['ou'], vgc: ['vgc2025', 'vgc2024', 'vgc2023'], doubles: ['doublesou'] };

export const LEVELS = [50, 100];
// A ordem de tentativa de cada estilo mora em services/sprites.js (heroSpriteSources).
export const SPRITE_STYLES = [
  { value: '2d', label: '2D', hint: 'O sprite pixelado dos jogos, parado.' },
  { value: '2d-animated', label: '2D animado', hint: 'O animado de Black/White. Depois do nº 649, que ele não cobre, aparece o 2D parado.' },
  { value: '3d-animated', label: '3D animado', hint: 'O modelo 3D animado do Pokémon Showdown.' },
  { value: 'home', label: 'HOME', hint: 'O modelo 3D do Pokémon HOME, parado e em alta resolução. Ele não tem costas.' },
  { value: 'static', label: 'Estática', hint: 'A arte oficial, em alta resolução.' },
];
// Sprite dos cards e da Lista da Pokédex (services/api.js gridSpriteUrl). A economia de dados força a pixel art.
export const GRID_SPRITE_STYLES = [
  { value: '2d', label: 'Pixel art', hint: 'O sprite dos jogos, o mais leve.' },
  { value: 'official', label: 'Arte oficial', hint: 'A ilustração oficial, em alta resolução. Pesa bem mais que a pixel art.' },
  { value: 'home', label: 'HOME', hint: 'O modelo 3D do Pokémon HOME, parado. Pesa bem mais que a pixel art.' },
];
// Aba em que a ficha do Pokémon abre.
export const SHEET_TABS = [
  { value: 'overview', label: 'Resumo' },
  { value: 'moves', label: 'Golpes' },
  { value: 'builds', label: 'Builds' },
  { value: 'competitive', label: 'Competitivo' },
];
export const UNIT_SYSTEMS = [
  { value: 'metric', label: 'Metros e quilos' },
  { value: 'imperial', label: 'Pés e libras' },
];
// O número grande do resultado da calculadora.
export const DAMAGE_DISPLAYS = [
  { value: 'percent', label: '% do HP' },
  { value: 'hp', label: 'Pontos de HP' },
];
// EVs e natureza de um Pokémon escolhido à mão na calculadora e no time (utils/stats.js withSpread, utils/defaultSpread.js).
export const SPREADS = [
  { value: 'none', label: 'Sem EVs', hint: 'Sem EVs e natureza neutra, para montar do zero.' },
  { value: 'offense', label: 'Ofensivo', hint: '252 no ataque mais alto, 252 em Velocidade e 4 em HP, com a natureza que sobe esse ataque e baixa o outro.' },
  { value: 'bulk', label: 'Defensivo', hint: '252 em HP, 252 na defesa mais alta e 4 na outra, com a natureza que sobe essa defesa e baixa o ataque que ele menos usa.' },
  { value: 'smogon', label: 'Mais usado na Smogon', hint: 'Os EVs e a natureza mais usados nas estatísticas mensais da Smogon, no tier do formato padrão (ou no OU, se ele não tiver dados ali). Sem dados do Pokémon, fica sem EVs.' },
];

// Como o Comparar mostra os atributos base.
export const COMPARE_VIEWS = [
  { value: 'bars', label: 'Barras' },
  { value: 'hexagon', label: 'Hexágono' },
];
export const FONT_SCALES = [
  { value: 'normal', label: 'Normal', percent: 100 },
  { value: 'large', label: 'Grande', percent: 112.5 },
  { value: 'larger', label: 'Maior', percent: 125 },
];
// Sexo do perfil: escolhe a silhueta da escala de altura na ficha.
export const GENDERS = [
  { value: 'male', label: 'Masculino' },
  { value: 'female', label: 'Feminino' },
];
export const DISPLAY_NAME_MAX = 40;
// Altura de quem usa, em cm, para a escala da ficha (mesma faixa da coluna user_settings.height_cm).
export const HEIGHT_CM_MIN = 50;
export const HEIGHT_CM_MAX = 250;
// Teto de user_settings_dex_registered_size (migrações user_settings_sketch_mode e user_settings_dex_mode).
export const DEX_MAX = 2000;

export const DEFAULT_PREFERENCES = Object.freeze({
  display_name: null,
  gender: 'male',
  // null: a escala usa a altura de referência da silhueta.
  height_cm: null,
  default_format: 'ou',
  default_league_game: null,
  default_level: 100,
  sprite_style: '3d-animated',
  shiny_sprites: false,
  female_sprites: false,
  home_section: 'pokedex',
  reduce_motion: false,
  font_scale: 'normal',
  // Modo Pokédex: os nomes da grade que a pessoa registrou na própria dex (o resto aparece a lápis na grade).
  dex_mode: false,
  dex_registered: Object.freeze([]),
  // Desligada, a Pokédex mostra só as 1025 espécies (sem formas regionais e alternativas).
  show_forms: true,
  compare_view: 'bars',
  compare_tier: 'gen9ou',
  // null: a Pokédex lembra a última ordenação e o último modo usados neste navegador.
  pokedex_sort: null,
  pokedex_view: null,
  // null: a Pokédex abre na Nacional; um id de data/games.js abre a Regional desse jogo.
  default_dex_game: null,
  sheet_tab: 'overview',
  // null: a aba Golpes abre no jogo mais recente do Pokémon.
  moves_game: null,
  grid_sprite_style: '2d',
  units: 'metric',
  damage_display: 'percent',
  default_spread: 'smogon',
  high_contrast: false,
});

const oneOf = (options) => (value) => options.some((option) => option.value === value);

// Preferências de escolha fechada ou com faixa: um valor fora disso (linha antiga, gravação manual no banco) vale o
// padrão em vez de chegar à tela. As demais só precisam ter o mesmo tipo do padrão.
const VALID = {
  default_format: oneOf(FORMATS),
  default_level: (value) => LEVELS.includes(value),
  gender: oneOf(GENDERS),
  height_cm: (value) => Number.isInteger(value) && value >= HEIGHT_CM_MIN && value <= HEIGHT_CM_MAX,
  display_name: (value) => typeof value === 'string' && value.length <= DISPLAY_NAME_MAX,
  sprite_style: oneOf(SPRITE_STYLES),
  grid_sprite_style: oneOf(GRID_SPRITE_STYLES),
  sheet_tab: oneOf(SHEET_TABS),
  units: oneOf(UNIT_SYSTEMS),
  damage_display: oneOf(DAMAGE_DISPLAYS),
  default_spread: oneOf(SPREADS),
  compare_view: oneOf(COMPARE_VIEWS),
  font_scale: oneOf(FONT_SCALES),
  dex_registered: (value) => Array.isArray(value) && value.length <= DEX_MAX && value.every((name) => typeof name === 'string'),
};

/** Se `value` serve para a preferência `key`. null só vale nas que têm null como padrão. */
export function isValidPreference(key, value) {
  if (!Object.hasOwn(DEFAULT_PREFERENCES, key)) return false;
  const fallback = DEFAULT_PREFERENCES[key];
  if (value === null) return fallback === null;
  if (VALID[key]) return VALID[key](value);
  return fallback === null ? typeof value === 'string' : typeof value === typeof fallback;
}

export const withDefaults = (row) => {
  const merged = { ...DEFAULT_PREFERENCES };
  for (const key of Object.keys(DEFAULT_PREFERENCES)) {
    if (row?.[key] != null && isValidPreference(key, row[key])) merged[key] = row[key];
  }
  return merged;
};

/** Nome de exibição limpo: espaços nas pontas fora, vazio vira null (volta ao nome do e-mail). */
export function normalizeDisplayName(value) {
  const trimmed = String(value ?? '').trim().replace(/\s+/g, ' ');
  return trimmed ? trimmed.slice(0, DISPLAY_NAME_MAX) : null;
}

/**
 * Registra ou tira um Pokémon da dex. Devolve a lista nova, ou null quando nada muda (registrar quem já está, tirar
 * quem não está, ou registrar com a dex cheia).
 */
export function toggleRegistered(registered, name, on) {
  const has = registered.includes(name);
  if (!name || on === has) return null;
  if (!on) return registered.filter((entry) => entry !== name);
  return registered.length >= DEX_MAX ? null : [...registered, name];
}

/**
 * `api` = { fetch(userId) → linha ou null, save(userId, patch) }; `root` é o <html>, onde moram a classe de
 * animações reduzidas e a escala da fonte.
 */
export function createPreferencesStore({ api, root, onSaveError }) {
  let state = { userId: null, status: 'signed-out', values: DEFAULT_PREFERENCES };
  let confirmed = DEFAULT_PREFERENCES;
  let account = 0;
  const pending = new Map(); // chave → id da última escolha, para só a última que falhar reverter
  let choice = 0;
  const listeners = new Set();

  function applyRoot(values) {
    if (!root) return;
    root.classList?.toggle('reduce-motion', values.reduce_motion);
    root.classList?.toggle('high-contrast', values.high_contrast);
    const scale = FONT_SCALES.find((option) => option.value === values.font_scale) ?? FONT_SCALES[0];
    if (root.style) root.style.fontSize = scale.percent === 100 ? '' : `${scale.percent}%`;
  }

  function set(next) {
    state = next;
    applyRoot(state.values);
    listeners.forEach((listener) => listener());
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,

    /** Troca de conta (ou saída): visitante volta aos padrões; conta carrega a própria linha. */
    async restore(userId) {
      if (userId === state.userId && state.status !== 'error') return;
      const current = ++account;
      confirmed = DEFAULT_PREFERENCES;
      pending.clear();
      if (!userId) {
        set({ userId: null, status: 'signed-out', values: DEFAULT_PREFERENCES });
        return;
      }
      set({ userId, status: 'loading', values: DEFAULT_PREFERENCES });
      try {
        const row = await api.fetch(userId);
        if (current !== account) return;
        confirmed = withDefaults(row);
        set({ userId, status: 'ready', values: confirmed });
      } catch (error) {
        if (current !== account) return;
        console.warn('Preferências indisponíveis:', error);
        set({ userId, status: 'error', values: DEFAULT_PREFERENCES });
      }
    },

    /** Muda uma ou mais preferências. Resolve true se gravou, false se falhou (e já reverteu). */
    async save(changes) {
      const { userId } = state;
      if (!userId) return false;
      const patch = Object.fromEntries(Object.entries(changes).filter(([key, value]) => isValidPreference(key, value)));
      if (Object.keys(patch).length !== Object.keys(changes).length) {
        console.warn('Preferência fora do permitido, ignorada:', Object.keys(changes).filter((key) => !(key in patch)));
      }
      if (Object.keys(patch).length === 0) return false;
      const current = account;
      const id = ++choice;
      Object.keys(patch).forEach((key) => pending.set(key, id));
      set({ ...state, values: { ...state.values, ...patch } });
      try {
        await api.save(userId, patch);
        if (current !== account) return false;
        confirmed = { ...confirmed, ...patch };
        return true;
      } catch (error) {
        if (current !== account) return false;
        // Reverte só as chaves cuja última escolha foi esta.
        const reverted = Object.fromEntries(Object.keys(patch).filter((key) => pending.get(key) === id).map((key) => [key, confirmed[key]]));
        set({ ...state, values: { ...state.values, ...reverted } });
        onSaveError?.(error);
        return false;
      }
    },
  };
}
