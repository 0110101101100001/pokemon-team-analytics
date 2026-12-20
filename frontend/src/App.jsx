import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthButton from "./components/AuthButton";
import AboutButton from "./components/AboutButton";
import SearchButton from "./components/SearchButton";
import BackToTopButton from "./components/BackToTopButton";
import Colophon from "./components/layout/Colophon";
import MobileNav from "./components/layout/MobileNav";
import CompareTray from "./components/compare/CompareTray";
import CompareSelectionBar from "./components/compare/CompareSelectionBar";
import Toast from "./components/Toast";
import PartyNotice from "./components/PartyNotice";
import BlobDefs from "./components/BlobDefs";
import AppHeader from "./components/layout/AppHeader";
import ThemeFx from "./components/ThemeFx";
import SmeargleLoader from "./components/SmeargleLoader";
import BrushLoader from "./components/BrushLoader";
import PokemonSheet, { loadPokemonDrawer } from "./components/PokemonSheet";
import { HeaderContext } from "./components/layout/headerContext";
import PokedexSection from "./sections/PokedexSection";
import { DESKTOP_QUERY, PRIORITY_CARDS } from "./components/PokemonGrid";
import ErrorBoundary, { ModalErrorPanel } from "./components/ErrorBoundary";
import { DEFAULT_SECTION, LEGACY_PATHS, SECTIONS, legacyRedirect, sectionFromPath, sectionHref } from "./navigation/sections";
import { useHashOverlay, useHashRoute } from "./hooks/useHashPath";
import { formatHash, navigateHash, parseHash } from "./navigation/hashRoute";
import { SHEET_FORMAT_PARAM, SHEET_MODE_PARAM, SHEET_TAB_PARAM } from "./navigation/sheetParams";
import { isAccountTab } from "./components/account/accountTabs";
import { fromStoredTeam } from "./utils/savedTeams";
import { AppActionsContext } from "./components/builds/appActions";
import { isFutureBuild } from "./utils/builds";
import { usePokedexFilters } from "./hooks/usePokedexFilters";
import { usePokedexView } from "./hooks/usePokedexView";
import { spriteStyleFor } from "./hooks/useDataSaver";
import { SORT_PARAM, VIEW_PARAM } from "./utils/pokedexView";
import { GAMES } from "./data/games";
import { useScrollCollapsed } from "./hooks/useScrollCollapsed";
import { useAuthSession } from "./hooks/useAuthSession";
import { useUserCollections } from "./hooks/useUserCollections";
import { useAppUpdate } from "./hooks/useAppUpdate";
import { useTheme } from "./theme/useTheme";
import { usePreferences, usePreferencesSession } from "./preferences/usePreferences";
import {
  fetchEggGroupIndex, fetchPokemonDetail, fetchPokemonList, fetchPokemonSpecies, fetchSpeciesList, fetchTypeIndex,
  gridSpriteUrl,
} from "./services/api";
import { preloadImages, withTimeout } from "./utils/bootPreload";
import { buildPokedexEntries } from "./utils/pokedex";
import { COMPARE_LIMIT, toggleCompared } from "./utils/compare";
import { createFilter, filterKey, formatSlug } from "./utils/filters";
import { applyChampionsSet, applyDefaultSpread, newMemberSet } from "./utils/defaultSpread";
import { SMOGON_RULES, championsRules, isChampions, rulesOfSaved, toChampionsSet } from "./utils/teamRules";
import { useChampionsLegality } from "./hooks/useChampionsLegality";
import { TEAM_SIZE, speciesOf, teamSlotFor } from "./utils/teamSlots";
import { isBirthdayTheme, obtainedMessage, scienceMessage, teamFullMessage } from "./theme/birthday";

// A Pokédex é a tela de entrada; as outras seções só são baixadas quando a aba é aberta (ou quando o site abre
// direto nelas: aí o pacote vem antes de a tela de carregamento sair).
const SECTION_LOADERS = {
  moves: () => import("./sections/MovesSection"),
  abilities: () => import("./sections/AbilitiesSection"),
  items: () => import("./sections/ItemsSection"),
  trainers: () => import("./sections/TrainersSection"),
  teamBuilder: () => import("./sections/TeamBuilderSection"),
  // A calculadora só abre com o motor de dano (@smogon/calc, em um pacote à parte) já carregado.
  damageCalculator: () => import("./sections/DamageCalculatorSection").then((module) => module.loadCalcEngine().then(() => module)),
  types: () => import("./sections/TypesSection"),
  roulette: () => import("./sections/RouletteSection"),
  champions: () => import("./sections/ChampionsSection"),
  favoritesBoard: () => import("./sections/FavoritesBoardSection"),
};
const MovesSection = lazy(SECTION_LOADERS.moves);
const AbilitiesSection = lazy(SECTION_LOADERS.abilities);
const ItemsSection = lazy(SECTION_LOADERS.items);
const TrainersSection = lazy(SECTION_LOADERS.trainers);
const TeamBuilderSection = lazy(SECTION_LOADERS.teamBuilder);
const DamageCalculatorSection = lazy(SECTION_LOADERS.damageCalculator);
const TypesSection = lazy(SECTION_LOADERS.types);
const RouletteSection = lazy(SECTION_LOADERS.roulette);
const ChampionsSection = lazy(SECTION_LOADERS.champions);
const FavoritesBoardSection = lazy(SECTION_LOADERS.favoritesBoard);
const NotFoundSection = lazy(() => import("./sections/NotFoundSection"));
// O "Sobre" e a ficha (em PokemonSheet) só abrem por ação do usuário: ficam fora do pacote inicial.
const AboutModal = lazy(() => import("./components/AboutModal"));
const AuthModal = lazy(() => import("./components/AuthModal"));
const CompareModal = lazy(() => import("./components/compare/CompareModal"));
const GlobalSearch = lazy(() => import("./components/GlobalSearch"));

const APP_NAME = "Smearglepedia";
const POKEMON_PARAM = "pokemon";
// Jogo do "Onde encontrar" que a ficha abre já aberto (o item segurado leva direto ao Pokémon naquele jogo).
const ENCOUNTER_PARAM = "encontro";
// Configurações da conta abertas, e em qual aba: `?conta=perfil|times|aparencia`.
const ACCOUNT_PARAM = "conta";
// Tetos da abertura: quanto a sessão e as preferências da conta podem segurar a tela de carregamento, e quanto o
// resto (pacote da seção, fontes, primeiros sprites) pode esperar depois disso.
const AUTH_WAIT_MS = 4000;
const ASSETS_WAIT_MS = 2500;
// Espera depois da abertura antes de baixar a ficha em segundo plano.
const DRAWER_PREFETCH_DELAY_MS = 1500;

function SectionFallback() {
  return <BrushLoader label="Carregando..." className="py-24" />;
}

export default function App() {
  const [pokemonList, setPokemonList] = useState([]);
  const [dataReady, setDataReady] = useState(false);
  const [booted, setBooted] = useState(false);
  const [authTimedOut, setAuthTimedOut] = useState(false);
  const [eggGroupNames, setEggGroupNames] = useState([]);
  // A sessão inicial chega pelo primeiro evento de login (INITIAL_SESSION); até lá o tema não é tocado.
  const { session, ready: authReady, open: authOpen, recovery: authRecovery, openAuth, closeAuth } = useAuthSession();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [team, setTeam] = useState([]);
  // Smogon ou um formato do Champions: escolhido com o time vazio e fixo enquanto ele tiver alguém.
  const [teamRules, setTeamRules] = useState(SMOGON_RULES);
  const [compared, setCompared] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  // Modo de seleção para comparar nas telas de toque (sem hover, a balança do card fica escondida).
  const [compareSelecting, setCompareSelecting] = useState(false);
  const [toast, setToast] = useState(null);
  // Build escolhida em "Minhas builds" que a calculadora ainda vai montar ({ id, build }).
  const [pendingBuild, setPendingBuild] = useState(null);
  // A lista atual para o callback de comparação, que fica estável: os cards da grade não re-renderizam a cada toque.
  const comparedRef = useRef(compared);
  comparedRef.current = compared;
  const comparedSet = useMemo(() => new Set(compared), [compared]);
  // Nó do header onde a seção ativa desenha os próprios filtros (ver HeaderToolbar).
  const [toolbarSlot, setToolbarSlot] = useState(null);

  const route = useHashRoute();
  const section = sectionFromPath(route.segments[0]);
  // Um primeiro segmento que não é de nenhuma seção abre a 404 (o header segue marcando a Pokédex).
  const notFound = Boolean(route.segments[0])
    && !LEGACY_PATHS[route.segments[0]]
    && !SECTIONS.some((candidate) => candidate.path === route.segments[0]);
  // `#/movimentos` (links antigos) vira `#/golpes` sem criar entrada no histórico.
  useEffect(() => {
    const target = legacyRedirect(window.location.hash);
    if (target) navigateHash(target, { replace: true });
  }, [route]);
  // Página inicial da conta: só quando o site abriu sem seção no endereço, e uma vez por carregamento.
  const openedWithoutSection = useRef(!parseHash(window.location.hash).segments[0]);
  // A ficha aberta mora no endereço (`?pokemon=garchomp`): o link abre a ficha e o botão voltar a fecha.
  const selectedPokemon = route.params.get(POKEMON_PARAM);
  const sheet = useHashOverlay(Boolean(selectedPokemon));
  const accountParam = route.params.get(ACCOUNT_PARAM);
  const accountTab = isAccountTab(accountParam) ? accountParam : null;
  const accountOverlay = useHashOverlay(Boolean(accountTab));
  const collections = useUserCollections(session);
  const { toggleFavorite, recordView } = collections;
  const pokedex = usePokedexFilters(pokemonList);
  // Ordenação e Grade/Lista: valem em Todos, Favoritos e Histórico e vão para a URL da Pokédex (?sort=&view=).
  const pokedexView = usePokedexView(route, section.id === "pokedex");
  const collapsed = useScrollCollapsed();

  useEffect(() => {
    let active = true;
    // Espécies base + formas regionais/alternativas; Megas e Gigantamax ficam no drawer.
    // /pokemon?limit=2000 já traz todas as varieties em uma só requisição (evita 1025 requisições a /pokemon-species).

    Promise.all([fetchPokemonList(), fetchSpeciesList(), fetchTypeIndex(), fetchEggGroupIndex()])
      .then(([pokemon, species, typeIndex, eggGroups]) => {
        if (!active) return;
        const entries = buildPokedexEntries({ pokemon, species, typeIndex, eggGroupIndex: eggGroups.index });
        setPokemonList(entries);
        setEggGroupNames(eggGroups.names);

      })
      .catch((err) => console.error("Erro ao carregar lista:", err))
      .finally(() => active && setDataReady(true));
    const authTimer = setTimeout(() => setAuthTimedOut(true), AUTH_WAIT_MS);
    return () => {
      active = false;
      clearTimeout(authTimer);
    };
  }, []);

  // Cada aba abre do topo e pinta o fundo com a sua tinta.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.style.setProperty("--section-wash", section.pigment);
    document.documentElement.dataset.section = section.id;
  }, [section]);

  // A guia do navegador leva o nome da ficha aberta ou da aba; a aba com descrição própria troca a meta description.
  useEffect(() => {
    const page = selectedPokemon ? formatSlug(selectedPokemon) : notFound ? "Página não encontrada" : section.title ?? section.label;
    document.title = `${page} · ${APP_NAME}`;
  }, [section, selectedPokemon, notFound]);

  const defaultDescription = useRef(null);
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    if (!meta) return;
    defaultDescription.current ??= meta.getAttribute("content");
    meta.setAttribute("content", section.description ?? defaultDescription.current);
  }, [section]);

  const entryByName = useMemo(() => new Map(pokemonList.map((p) => [p.name, p])), [pokemonList]);
  const legalIds = useChampionsLegality(teamRules, pokemonList);
  const headerContext = useMemo(() => ({ slot: toolbarSlot, collapsed }), [toolbarSlot, collapsed]);

  // O hash sem o parâmetro da ficha; os outros segmentos (o treinador aberto, por exemplo) continuam.
  // `sheet`: { tab, mode, format } para abrir a ficha em uma aba e em um modo (Smogon | Champions) definidos. O modo e
  // o formato ficam no endereço enquanto a ficha está aberta; a aba de abertura vale só para a ficha pedida.
  const hashWithPokemon = useCallback((name, encounterGame = null, sheet = null) => {
    const params = new URLSearchParams(route.params);
    if (name) params.set(POKEMON_PARAM, name);
    else params.delete(POKEMON_PARAM);
    if (name && encounterGame) params.set(ENCOUNTER_PARAM, encounterGame);
    else params.delete(ENCOUNTER_PARAM);
    if (sheet?.tab) params.set(SHEET_TAB_PARAM, sheet.tab);
    else params.delete(SHEET_TAB_PARAM);
    if (!name) params.delete(SHEET_MODE_PARAM);
    else if (sheet?.mode) params.set(SHEET_MODE_PARAM, sheet.mode);
    if (name && sheet?.format) params.set(SHEET_FORMAT_PARAM, sheet.format);
    return formatHash(route.segments.length ? route.segments : [section.path], params);
  }, [route, section]);

  // O endereço com a aba da conta trocada (ou sem ela); a seção e a ficha aberta continuam.
  const hashWithAccount = useCallback((tab) => {
    const params = new URLSearchParams(route.params);
    if (tab) params.set(ACCOUNT_PARAM, tab);
    else params.delete(ACCOUNT_PARAM);
    return formatHash(route.segments.length ? route.segments : [section.path], params);
  }, [route, section]);
  const openAccount = useCallback((tab) => accountOverlay.open(hashWithAccount(tab)), [accountOverlay, hashWithAccount]);
  const changeAccountTab = useCallback((tab) => navigateHash(hashWithAccount(tab), { replace: true }), [hashWithAccount]);
  const closeAccount = useCallback(() => accountOverlay.close(hashWithAccount(null)), [accountOverlay, hashWithAccount]);
  // Abrir um time salvo leva ao Team Builder no lugar da entrada das configurações: voltar não reabre o modal.
  const openSavedTeam = useCallback((saved) => {
    setTeam(fromStoredTeam(saved.pokemons, pokemonList));
    setTeamRules(rulesOfSaved(saved));
    navigateHash("#/times", { replace: true });
  }, [pokemonList]);
  const createTeam = useCallback(() => navigateHash("#/times", { replace: true }), []);
  // Time ou build de torneio do Champions → Team Builder com as regras do formato. Uma build (`append`) entra no time
  // aberto quando ele já é desse formato e tem vaga; um time inteiro começa um time novo.
  const openChampionsTeam = useCallback((members, formatId, { append = false } = {}) => {
    const sameFormat = isChampions(teamRules) && teamRules.formatId === formatId;
    setTeam((current) => {
      if (!append || !sameFormat) return members;
      const next = [...current];
      for (const member of members) if (teamSlotFor(next, member) === "ok") next.push(member);
      return next;
    });
    setTeamRules(championsRules(formatId));
    navigateHash("#/times");
  }, [teamRules]);

  // Trocar de Pokémon com a ficha já aberta (evolução, forma) não empilha histórico: voltar fecha a ficha.
  // `options.encounterGame`: abre a ficha no "Onde encontrar", com esse jogo aberto.
  const handleSelect = useCallback((name, options) => {
    sheet.open(hashWithPokemon(name, options?.encounterGame, options?.sheet), { replace: Boolean(selectedPokemon) });
    recordView(name);
  }, [sheet, hashWithPokemon, selectedPokemon, recordView]);
  const handleCloseModal = useCallback(() => sheet.close(hashWithPokemon(null)), [sheet, hashWithPokemon]);

  // "Ver Pokémon desse tipo" (página Tipos): o filtro de tipo da própria Pokédex, no lugar de outro filtro de tipo,
  // em Todos os Pokémon. Usa o estado de filtros que já existe; nada de parâmetro novo.
  const { activeFilters: pokedexFilters, addFilter: addPokedexFilter, removeFilter: removePokedexFilter, setCollection } = pokedex;
  const showPokemonOfType = useCallback((type) => {
    for (const filter of pokedexFilters) {
      if (filter.type === "type" && filter.value !== type) removePokedexFilter(filterKey(filter));
    }
    addPokedexFilter(createFilter("type", type));
    setCollection("all");
    navigateHash(sectionHref(DEFAULT_SECTION));
  }, [pokedexFilters, addPokedexFilter, removePokedexFilter, setCollection]);

  // Atalho de busca da 404: o texto vai para a busca da Pokédex, em Todos os Pokémon.
  const { setSearchTerm: setPokedexSearch } = pokedex;
  const searchPokedex = useCallback((term) => {
    setPokedexSearch(term);
    setCollection("all");
    navigateHash(sectionHref(DEFAULT_SECTION));
  }, [setPokedexSearch, setCollection]);

  // `flavor`: o ícone de uma referência do tema de aniversário (Toast, theme/birthday.js).
  // `persistent`: o aviso fica até a pessoa agir ou fechar (o da versão nova).
  const notify = useCallback((message, { tone = "success", action = null, flavor = null, persistent = false } = {}) => {
    setToast({ id: Date.now(), message, tone, action, flavor, persistent });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);
  // App instalado: deploy novo pronto vira um aviso com o botão de atualizar (hooks/useAppUpdate).
  useAppUpdate(useCallback((apply) => {
    notify("Saiu uma versão nova do site.", { tone: "info", persistent: true, action: { label: "Atualizar", onClick: apply } });
  }, [notify]));
  // Sem login, o favorito fica no navegador (useUserCollections) e sobe para a conta ao entrar. No aniversário, quem
  // entra nos favoritos sai do baú da Zelda ("Você obteve <nome>!"); nos outros temas, sem aviso.
  // O conjunto vai por ref: a função fica estável e os cards memorizados não re-renderizam a cada favorito.
  const favoriteSetRef = useRef(collections.favoriteSet);
  favoriteSetRef.current = collections.favoriteSet;
  const handleToggleFavorite = useCallback((name) => {
    if (isBirthdayTheme() && !favoriteSetRef.current?.has(name)) notify(obtainedMessage(formatSlug(name)), { flavor: "chest" });
    return toggleFavorite(name);
  }, [toggleFavorite, notify]);
  // Abre a build na calculadora, no lugar da entrada das configurações (voltar não reabre o modal).
  const openBuildInCalculator = useCallback((build) => {
    if (isFutureBuild(build)) {
      notify("Esta build foi salva por uma versão mais nova do site. Recarregue a página para abri-la.", { tone: "info" });
      return;
    }
    setPendingBuild({ id: Date.now(), build });
    navigateHash("#/calculadora", { replace: true });
  }, [notify]);
  const clearPendingBuild = useCallback(() => setPendingBuild(null), []);
  const notifyProfileError = useCallback((message) => notify(message, { tone: "info" }), [notify]);
  const notifyThemeError = useCallback(() => notify("Não foi possível salvar o tema", { tone: "info" }), [notify]);
  const [theme, chooseTheme] = useTheme(session?.user?.id ?? null, authReady, notifyThemeError);
  const notifyPreferenceError = useCallback(() => notify("Não foi possível salvar a preferência", { tone: "info" }), [notify]);
  usePreferencesSession(session?.user?.id ?? null, authReady, notifyPreferenceError);
  const preferences = usePreferences();
  useEffect(() => {
    if (preferences.status !== "ready" || !openedWithoutSection.current) return;
    openedWithoutSection.current = false;
    const home = preferences.values.home_section;
    // Se a pessoa já navegou enquanto as preferências carregavam, a escolha dela vale.
    if (home !== DEFAULT_SECTION.path && !parseHash(window.location.hash).segments[0]) {
      navigateHash(formatHash([home], parseHash(window.location.hash).params), { replace: true });
    }
  }, [preferences.status, preferences.values.home_section]);
  // Abertura da Pokédex pela conta (Preferências): uma vez por conta carregada. O que o endereço traz (?sort=,
  // ?view=) manda, e sem preferência vale a última escolha deste navegador.
  const dexDefaultsFor = useRef(null);
  const { choose: chooseDexView } = pokedexView;
  const { setScope: setDexScope, selectGame: selectDexGame } = pokedex;
  useEffect(() => {
    if (preferences.status !== "ready" || dexDefaultsFor.current === preferences.userId) return;
    dexDefaultsFor.current = preferences.userId;
    const { pokedex_sort: sort, pokedex_view: view, default_dex_game: game } = preferences.values;
    const { params } = parseHash(window.location.hash);
    const patch = {};
    if (sort && !params.has(SORT_PARAM)) patch.sort = sort;
    if (view && !params.has(VIEW_PARAM)) patch.view = view;
    if (Object.keys(patch).length) chooseDexView(patch);
    if (game && GAMES.some((entry) => entry.id === game)) {
      setDexScope("regional");
      selectDexGame(game);
    }
  }, [preferences.status, preferences.userId, preferences.values, chooseDexView, setDexScope, selectDexGame]);
  // A tela de carregamento só sai com a primeira tela pronta: a sessão e as preferências da conta (formas, modo
  // Pokédex, página inicial) já aplicadas, o pacote da seção aberta, as fontes e os sprites dos primeiros cards.
  const userId = session?.user?.id ?? null;
  const accountSettled = authReady && (!userId || (preferences.userId === userId && preferences.status !== "loading"));
  useEffect(() => {
    if (booted || !dataReady || !(accountSettled || authTimedOut)) return undefined;
    let active = true;
    const { segments, params } = parseHash(window.location.hash);
    const firstSection = sectionFromPath(segments[0] ?? (preferences.status === "ready" ? preferences.values.home_section : undefined));
    const tasks = [document.fonts?.ready, SECTION_LOADERS[firstSection.id]?.()];
    const sheetName = params.get(POKEMON_PARAM)?.toLowerCase().trim();
    // Aberto direto em uma ficha: o pacote dela e os dados do Pokémon (as mesmas requisições em cache que ela faz).
    if (sheetName) tasks.push(loadPokemonDrawer(), fetchPokemonDetail(sheetName), fetchPokemonSpecies(sheetName));
    else if (firstSection.id === DEFAULT_SECTION.id && pokedexView.sort === "number" && pokedex.collection === "all") {
      // O sprite recortado do desktop e o da Lista leem os pixels (CORS): o pré-carregamento usa o mesmo modo.
      const crossOrigin = pokedexView.view === "list" || window.matchMedia?.(DESKTOP_QUERY).matches ? "anonymous" : null;
      // O mesmo sprite que os cards vão pedir (Sprite da grade; pixel art com a economia de dados).
      const gridStyle = spriteStyleFor(preferences.values.grid_sprite_style);
      const first = pokemonList.filter((entry) => preferences.values.show_forms || !entry.isForm).slice(0, PRIORITY_CARDS).map((entry) => gridSpriteUrl(entry.id, gridStyle));
      tasks.push(preloadImages(first, { crossOrigin }));
    }
    withTimeout(Promise.allSettled(tasks), ASSETS_WAIT_MS).then(() => active && setBooted(true));
    return () => { active = false; };
  }, [booted, dataReady, accountSettled, authTimedOut, preferences, pokedexView, pokedex.collection, pokemonList]);

  // Com a primeira tela pronta, a ficha é baixada em segundo plano (o primeiro clique já abre na hora), sem disputar
  // a abertura com as fontes e os sprites.
  useEffect(() => {
    if (!booted) return undefined;
    let idle = 0;
    const timer = setTimeout(() => {
      idle = (window.requestIdleCallback ?? setTimeout)(() => loadPokemonDrawer().catch(() => {}), { timeout: 4000 });
    }, DRAWER_PREFETCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      (window.cancelIdleCallback ?? clearTimeout)(idle);
    };
  }, [booted]);

  // O botão da ficha alterna: a entrada da grade entra no time com um set vazio (como pelo Team Builder) ou,
  // se a espécie já está no time, sai dele. Um aviso confirma o que aconteceu.
  const handleToggleTeam = useCallback((entry) => {
    const name = formatSlug(entry.name);
    const slot = teamSlotFor(team, entry);
    const champions = isChampions(teamRules);
    if (slot === "ok" && legalIds && !legalIds.has(entry.id)) {
      notify(`${name} não está no roster do formato do Champions do seu time.`, { tone: "info" });
      return;
    }
    if (slot === "taken") notify(`${name} saiu do time.`, { tone: "info" });
    else if (slot === "ok") {
      // No aniversário, o baú da Zelda: "Você obteve <nome>!".
      const birthday = isBirthdayTheme();
      notify(
        birthday ? obtainedMessage(name, `${team.length + 1}/${TEAM_SIZE}`) : `${name} entrou no time (${team.length + 1}/${TEAM_SIZE}).`,
        { action: { label: "Ver time", href: "#/times" }, flavor: birthday ? "chest" : null },
      );
    }
    else notify(isBirthdayTheme() ? teamFullMessage(TEAM_SIZE) : `O time já tem ${TEAM_SIZE} Pokémon.`, { tone: "info" });
    setTeam((current) => {
      const slot = teamSlotFor(current, entry);
      if (slot === 'taken') return current.filter((member) => speciesOf(member) !== speciesOf(entry));
      if (slot !== 'ok') return current;
      return [...current, { ...entry, set: champions ? toChampionsSet(newMemberSet()) : newMemberSet() }];
    });
    if (slot !== "ok") return;
    if (champions) applyChampionsSet(setTeam, entry, teamRules.formatId);
    else applyDefaultSpread(setTeam, entry);
  }, [team, teamRules, legalIds, notify]);

  const openCompare = useCallback(() => setCompareOpen(true), []);
  // Pelo aviso, a comparação abre no lugar da ficha, que ficaria por cima dela.
  const openCompareFromToast = useCallback(() => {
    handleCloseModal();
    setCompareOpen(true);
  }, [handleCloseModal]);

  // Comparação: a ficha e o card alternam o Pokémon na lista; dentro da comparação, o seletor só acrescenta.
  const toggleCompare = useCallback((pokemonName) => {
    const compared = comparedRef.current;
    const name = formatSlug(pokemonName);
    if (compared.includes(pokemonName)) {
      notify(`${name} saiu da comparação.`, { tone: "info" });
    } else if (compared.length >= COMPARE_LIMIT) {
      notify(`A comparação já tem ${COMPARE_LIMIT} Pokémon.`, { tone: "info" });
    } else {
      const count = compared.length + 1;
      // No aniversário, a comparação é um teste do Portal 2.
      const slot = `${count}/${COMPARE_LIMIT}`;
      notify(isBirthdayTheme() ? scienceMessage(name, slot) : `${name} na comparação (${slot}).`, {
        action: count >= 2 ? { label: "Comparar", onClick: openCompareFromToast } : null,
      });
    }
    setCompared((current) => toggleCompared(current, pokemonName));
  }, [notify, openCompareFromToast]);
  const addCompared = useCallback(
    (name) => setCompared((current) => (current.includes(name) ? current : toggleCompared(current, name))),
    [],
  );
  const removeCompared = useCallback((name) => setCompared((current) => current.filter((candidate) => candidate !== name)), []);
  const clearCompared = useCallback(() => {
    setCompared([]);
    setCompareOpen(false);
  }, []);
  const closeCompare = useCallback(() => setCompareOpen(false), []);
  const toggleCompareSelecting = useCallback(() => setCompareSelecting((on) => !on), []);
  const confirmCompareSelection = useCallback(() => {
    setCompareSelecting(false);
    setCompareOpen(true);
  }, []);
  const cancelCompareSelection = useCallback(() => {
    setCompareSelecting(false);
    setCompared([]);
  }, []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  // Ctrl+K (ou Cmd+K) abre a busca do site em qualquer tela.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  const openAbout = useCallback(() => setAboutOpen(true), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);
  const appActions = useMemo(
    () => ({ session, openLogin: openAuth, notify, openBuildInCalculator }),
    [session, openAuth, notify, openBuildInCalculator],
  );

  if (!booted) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <SmeargleLoader label="Carregando..." />
      </div>
    );
  }

  const renderSection = () => {
    if (notFound) return <NotFoundSection onSearch={searchPokedex} />;
    switch (section.id) {
      case "moves":
        return <MovesSection entryByName={entryByName} onSelectPokemon={handleSelect} />;
      case "abilities":
        return <AbilitiesSection entryByName={entryByName} onSelectPokemon={handleSelect} />;
      case "items":
        return <ItemsSection entryByName={entryByName} onSelectPokemon={handleSelect} />;
      case "trainers":
        return <TrainersSection entryByName={entryByName} onSelectPokemon={handleSelect} />;
      case "types":
        return <TypesSection onShowPokemon={showPokemonOfType} />;
      case "roulette":
        return <RouletteSection pokemonList={pokemonList} onSelectPokemon={handleSelect} onShowPokemon={showPokemonOfType} />;
      case "champions":
        return <ChampionsSection pokemonList={pokemonList} onSelectPokemon={handleSelect} onOpenTeam={openChampionsTeam} />;
      case "favoritesBoard":
        return <FavoritesBoardSection pokemonList={pokemonList} userId={userId} />;
      case "teamBuilder":
        return (
          <TeamBuilderSection
            team={team}
            onTeamChange={setTeam}
            rules={teamRules}
            onRulesChange={setTeamRules}
            legalIds={legalIds}
            pool={pokemonList}
            session={session}
            collections={collections}
            entryByName={entryByName}
          />
        );
      case "damageCalculator":
        return (
          <DamageCalculatorSection
            pool={pokemonList}
            team={team}
            session={session}
            onLogin={openAuth}
            pendingBuild={pendingBuild}
            onBuildLoaded={clearPendingBuild}
          />
        );
      default:
        return (
          <PokedexSection
            pokedex={pokedex}
            pokemonList={pokemonList}
            entryByName={entryByName}
            eggGroupNames={eggGroupNames}
            collections={collections}
            selectedName={selectedPokemon}
            pokedexView={pokedexView}
            onSelect={handleSelect}
            onToggleFavorite={handleToggleFavorite}
            comparedSet={comparedSet}
            onToggleCompare={toggleCompare}
            compareSelecting={compareSelecting}
            onToggleCompareSelecting={toggleCompareSelecting}
            onLogin={openAuth}
          />
        );
    }
  };

  return (
    <AppActionsContext.Provider value={appActions}>
    <HeaderContext.Provider value={headerContext}>
      <div className="relative min-h-screen">
        <BlobDefs />
        {authOpen && (
          <ErrorBoundary name="o login" fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={closeAuth} />}>
            <Suspense fallback={null}>
              <AuthModal recovery={authRecovery} onClose={closeAuth} />
            </Suspense>
          </ErrorBoundary>
        )}
        {searchOpen && (
          <ErrorBoundary name="a busca" fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={closeSearch} />}>
            <Suspense fallback={null}>
              <GlobalSearch pool={pokemonList} onSelectPokemon={handleSelect} onClose={closeSearch} />
            </Suspense>
          </ErrorBoundary>
        )}
        {aboutOpen && (
          <ErrorBoundary name="o Sobre" fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={closeAbout} />}>
            <Suspense fallback={null}>
              <AboutModal onClose={closeAbout} />
            </Suspense>
          </ErrorBoundary>
        )}

        <AppHeader activeId={section.id} collapsed={collapsed} toolbarRef={setToolbarSlot} profilePool={pokemonList} profileUser={session?.user} onProfileError={notifyProfileError}
          onLogin={openAuth}
          theme={theme}
          onChooseTheme={chooseTheme}
          accountTab={accountTab}
          onOpenAccount={openAccount}
          onAccountTab={changeAccountTab}
          onCloseAccount={closeAccount}
          onOpenTeam={openSavedTeam}
          onCreateTeam={createTeam}
          collections={collections}
          accountAction={<AuthButton session={session} onOpen={openAuth} />}
        >
          <SearchButton onClick={openSearch} />
          <AboutButton onClick={openAbout} />
        </AppHeader>
        {/* Decorações animadas dos temas especiais; depois do header, cujos encaixes ela usa. Nos outros temas, nada. */}
        <ThemeFx />
        {/* Só no dia de festa, para quem tem outro tema salvo: o convite para experimentar o de aniversário. */}
        <PartyNotice />

        {/*
          Sem manchas soltas nas margens: elas eram cortadas pelos cards e criavam rolagem horizontal a 1280px.
          O único padrão de fundo é a trama de pontos da página (body), repetida e atrás de tudo.
        */}
        {/* Pelo menos a altura da tela: enquanto a seção carrega, o rodapé fica abaixo da dobra e não salta. */}
        <main className="page-container relative min-h-[calc(100dvh-var(--app-header-reserve,136px))] pt-4 pb-16 sm:pt-10 lg:pt-5">
          <div key={notFound ? "not-found" : section.id} className="relative animate-section-in motion-reduce:animate-none">
            <ErrorBoundary name={`a seção ${section.id}`} resetKey={notFound ? "not-found" : section.id}>
              <Suspense fallback={<SectionFallback />}>{renderSection()}</Suspense>
            </ErrorBoundary>
          </div>
        </main>

        <Colophon onOpenAbout={openAbout} />
        <MobileNav activeId={section.id} onOpenAbout={openAbout} onOpenSearch={openSearch} />
        <BackToTopButton />
        <Toast toast={toast} onDismiss={dismissToast} />
        {compareSelecting && section.id === "pokedex" && !compareOpen && (
          <CompareSelectionBar count={compared.length} onCompare={confirmCompareSelection} onCancel={cancelCompareSelection} />
        )}
        {!compareOpen && !(compareSelecting && section.id === "pokedex") && (
          <CompareTray names={compared} entryByName={entryByName} onRemove={removeCompared} onOpen={openCompare} />
        )}
        {compareOpen && (
          <ErrorBoundary name="o Comparar" fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={closeCompare} />}>
          <Suspense fallback={null}>
            <CompareModal
              names={compared}
              entryByName={entryByName}
              pool={pokemonList}
              onAdd={addCompared}
              onRemove={removeCompared}
              onClear={clearCompared}
              onSelectPokemon={handleSelect}
              onClose={closeCompare}
            />
          </Suspense>
          </ErrorBoundary>
        )}

        {selectedPokemon && (
          <ErrorBoundary name="a ficha" resetKey={selectedPokemon} fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={handleCloseModal} />}>
          <PokemonSheet
            pokemonName={selectedPokemon}
            onClose={handleCloseModal}
            favorites={collections.favoriteSet}
            gridEntries={entryByName}
            onToggleFavorite={handleToggleFavorite}
            team={team}
            onToggleTeam={handleToggleTeam}
            compared={compared}
            onToggleCompare={toggleCompare}
            onSelectPokemon={handleSelect}
            encounterGame={route.params.get(ENCOUNTER_PARAM)}
          />
          </ErrorBoundary>
        )}
      </div>
    </HeaderContext.Provider>
    </AppActionsContext.Provider>
  );
}
