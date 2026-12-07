import { Suspense, lazy, memo, useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import SectionTabs from './SectionTabs';
import { InkEdge, PaintSpeckle } from '../InkDecor';
import ProfileAvatar from '../profile/ProfileAvatar';
import AccountMenu from './AccountMenu';
import { seedHeaderReserve, useMeasureHeader } from './headerHeight';
import { useProfilePokemon } from '../../hooks/useProfilePokemon';
import { profileAccount } from '../../utils/profileAccount';
import { usePreferences } from '../../preferences/usePreferences';
import { DEFAULT_SECTION, TOOLBAR_SECTIONS, sectionHref } from '../../navigation/sections';
import { supabase } from '../../services/supabase';
import { DEFAULT_THEME, THEME_LOGOS, logosFor } from '../../theme/themes';
import ErrorBoundary, { ModalErrorPanel } from '../ErrorBoundary';

// As configurações só abrem por ação do usuário (ou link): ficam fora do pacote inicial.
const AccountSettings = lazy(() => import('../account/AccountSettings'));

/*
  Marca, por tema (THEME_LOGOS em theme/themes.js): um <picture> só, com a logo completa (482 × 96, com 2x) do sm em
  diante e a reduzida (emblema + "Smearglepedia", arquivo de cerca de 3x de 380 × 60) no celular. A caixa tem altura fixa por
  largura de tela e não muda ao recolher: o header recolhido só encolhe a logo com transform (e, onde ela sai para dar
  lugar à busca, com opacidade), então nada no layout se mexe durante a animação.
*/
const LOGO_SIZE = 'h-[clamp(36px,10vw,40px)] w-auto sm:h-[52px] lg:h-16 xl:h-[52px] min-[1340px]:h-16';
const LOGO_MOTION = 'origin-left transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const BRAND_ALT = 'Smearglepedia — guia de campo competitivo';

// O tema vem do atributo do <html>, que o script do <head> já definiu antes da primeira pintura: a logo nasce
// certa, sem esperar a sessão.
const subscribeTheme = (onChange) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
const readTheme = () => document.documentElement.dataset.theme || DEFAULT_THEME;

function BrandMark({ collapsed }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme);
  // Tema cujo arquivo falhou: cai para as logos do Smeargle.
  const [failedTheme, setFailedTheme] = useState(null);
  const { logo: full, reducedLogo: reduced } = failedTheme === theme ? THEME_LOGOS[DEFAULT_THEME] : logosFor(theme);

  return (
    <picture>
      <source media="(max-width: 639px)" srcSet={reduced.src} width={reduced.width} height={reduced.height} />
      <img
        src={full.src}
        srcSet={`${full.src} 1x, ${full.src2x} 2x`}
        alt={BRAND_ALT}
        width={full.width}
        height={full.height}
        decoding="async"
        onError={() => theme !== DEFAULT_THEME && setFailedTheme(theme)}
        className={`block max-w-none ${LOGO_SIZE} ${LOGO_MOTION} ${collapsed ? 'sm:scale-[0.8]' : ''}`}
      />
    </picture>
  );
}

/**
 * Header fixo pintado a nanquim: marca, abas das seções e as ações passadas em `children` na barra de cima; logo
 * abaixo, em toda a largura, a zona de controle da seção ativa. Os filtros não moram aqui: `toolbarRef` expõe um
 * espaço vazio que a seção preenche com <HeaderToolbar>; se a seção não tem filtros, o espaço some.
 * Do lg em diante só a barra de cima é papel escuro (com a borda rasgada embaixo) e os filtros ficam numa toolbar
 * clara (.header-tools); abaixo do lg o papel cobre as duas, como antes. Para isso a barra só é `relative` no lg:
 * abaixo dele a textura, os respingos e a borda rasgada se posicionam pelo <header> inteiro.
 *
 * Canto direito: o cartão da conta (avatar, nome, entrar ou sair) e Sobre. De xl em diante o grupo reserva sempre 261px e o que passa disso
 * avança sobre a folga até o menu, que assim fica no mesmo lugar com ou sem conta. O grupo tem de caber em 270px até
 * 1699px e em 365px depois: por isso, nas faixas apertadas, os rótulos perdem o ícone (.header-action-icon).
 */
function AppHeader({
  activeId, collapsed, toolbarRef, profilePool, profileUser, onProfileError, onLogin, accountAction, children,
  accountTab, onOpenAccount, onAccountTab, onCloseAccount, onOpenTeam, onCreateTeam, theme, onChooseTheme, collections,
}) {
  const [profileId, chooseProfile, profileStatus, profileIconStyle, chooseIconStyle] = useProfilePokemon(profileUser?.id ?? null, onProfileError);
  const { values: preferences } = usePreferences();
  const account = useMemo(() => profileAccount(profileUser, preferences.display_name), [profileUser, preferences.display_name]);
  const avatarRef = useRef(null);
  const headerRef = useRef(null);
  // Antes do primeiro render: a reserva já nasce com a altura esperada da seção.
  useState(() => seedHeaderReserve(activeId));
  useMeasureHeader(headerRef, collapsed, TOOLBAR_SECTIONS.has(activeId));
  const [signingOut, setSigningOut] = useState(false);
  // Celular: "Configurações da conta" abre na lista de seções; os atalhos (Times, Aparência...) abrem direto na aba.
  const [accountAtMenu, setAccountAtMenu] = useState(false);
  const openAccount = useCallback((tab, { menu = false } = {}) => {
    setAccountAtMenu(menu);
    onOpenAccount(tab);
  }, [onOpenAccount]);

  const signOut = useCallback(async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    setSigningOut(false);
    onCloseAccount();
  }, [onCloseAccount]);

  return (
    <>
    {/* O header é fixo; esta reserva ocupa o lugar dele no documento com a altura do header aberto. */}
    <div aria-hidden="true" className="h-[var(--app-header-reserve,136px)]" />
    <header
      ref={headerRef}
      data-collapsed={collapsed || undefined}
      className="app-header header-paper fixed inset-x-0 top-0 z-40 bg-header text-header-ink lg:bg-transparent"
    >
      <div className="header-bar lg:relative lg:isolate lg:z-10">
      <div aria-hidden="true" className="header-texture pointer-events-none absolute inset-0 -z-10" />
      {/* Encaixe das decorações dos temas especiais (ThemeFx) dentro do papel do header: atrás do conteúdo. */}
      <div aria-hidden="true" data-fx-slot="inside" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
      {/* Respingos no creme da logo, só nas bordas livres: nunca atrás da logo, de texto ou da busca. Somem no celular. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block">
        <PaintSpeckle variant={0} className="absolute -top-1 left-0 h-8 w-8 -translate-x-1/3 opacity-40" />
        <PaintSpeckle variant={1} className="absolute bottom-1 left-0 h-6 w-6 -translate-x-1/4 rotate-180 opacity-30" />
        <PaintSpeckle variant={2} className="absolute right-0 top-[18%] h-8 w-8 translate-x-1/3 -rotate-12 opacity-40" />
        <PaintSpeckle variant={1} className="absolute -bottom-1 right-0 h-7 w-7 translate-x-1/3 rotate-45 opacity-30" />
      </div>
      <div className={`page-container relative ${collapsed ? 'py-0.5 sm:py-1' : 'py-0.5 sm:py-3 lg:py-1'}`}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3 xl:flex-nowrap xl:gap-x-3 min-[1536px]:gap-x-6">
          <div className={`header-brand relative order-1 min-w-0 sm:shrink-0 ${LOGO_MOTION}`}>
            <a
              href={sectionHref(DEFAULT_SECTION)}
              // No celular a logo tem 36–40px: a camada invisível (after) leva o alvo de toque a 44px.
              className="relative block rounded-sketch after:absolute after:inset-x-0 after:-inset-y-1 after:z-10 after:content-[''] focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-pistachio/70 sm:after:hidden"
            >
              <BrandMark collapsed={collapsed} />
            </a>
          </div>

          {/* No celular a navegação fica na barra de baixo (MobileNav); aqui em cima só a marca e a conta. */}
          <SectionTabs activeId={activeId} compact={collapsed} className="header-nav order-3 w-full max-sm:hidden xl:order-2 xl:w-auto xl:flex-1" />

          <div className="header-actions order-2 ml-auto flex shrink-0 items-center justify-end gap-1 sm:gap-2 xl:order-3 xl:ml-0 xl:w-[261px] xl:gap-1.5 min-[1700px]:gap-2">
            {/* Logado: só o avatar, que abre o menu da conta. Visitante: o cartão com o convite e o botão Entrar. */}
            {profileUser ? (
              <AccountMenu
                profileId={profileId}
                iconStyle={profileIconStyle}
                account={account}
                compact={collapsed}
                onOpenAccount={openAccount}
                onSignOut={signOut}
                signingOut={signingOut}
                buttonRef={avatarRef}
              />
            ) : (
              <ProfileAvatar
                id={profileId}
                account={account}
                signedIn={false}
                compact={collapsed}
                onOpen={onLogin}
                action={accountAction}
                buttonRef={avatarRef}
              />
            )}
            {/* O Sobre vai para o "Mais" da barra de baixo no celular. */}
            <span className="hidden sm:contents">{children}</span>
          </div>
        </div>

      </div>
      {/* z negativo: a borda e as decorações dela ficam atrás do conteúdo do header (logo, abas, busca). */}
      <InkEdge className="absolute left-0 top-full -mt-px z-[-2]" />
      {/* Encaixe das decorações da borda de baixo (pisca-pisca, ovos, onda, wireframe): ThemeFx. Na frente do papel
          rasgado e atrás do conteúdo, para o fio das luzes nunca passar sobre a logo ou a busca no header compacto. */}
      <div aria-hidden="true" data-fx-slot="edge" className="pointer-events-none absolute inset-x-0 top-full z-[-1] -mt-px h-0" />
      </div>

      {/* Toolbar da seção: some inteira quando a seção não tem filtros. */}
      <div className="header-tools has-[[data-toolbar-slot]:empty]:hidden">
        {/* Abaixo do lg o respiro de baixo já vem da barra de cima (o papel é um só); no lg a toolbar tem o seu. */}
        <div className="page-container lg:pb-2">
          {/* flow-root: a margem da faixa fica aqui dentro, e as pinceladas nunca sobem até a logo e o menu. */}
          <div className="relative flow-root">
            <span aria-hidden="true" className="header-brush header-brush-left" />
            <span aria-hidden="true" className="header-brush header-brush-right" />
            <div ref={toolbarRef} data-toolbar-slot className="mt-0.5 w-full empty:hidden sm:mt-3 lg:mt-0" />
          </div>
        </div>
      </div>

      {accountTab && profileUser && (
        <ErrorBoundary name="as Configurações da conta" resetKey={accountTab} fallback={(props) => <ModalErrorPanel {...props} onRetry={props.reset} onClose={onCloseAccount} />}>
        <Suspense fallback={null}>
          <AccountSettings
            tab={accountTab}
            startAtMenu={accountAtMenu}
            onTabChange={onAccountTab}
            onClose={onCloseAccount}
            returnFocusRef={avatarRef}
            account={account}
            profile={{
              userId: profileUser.id, pool: profilePool, selectedId: profileId, saveStatus: profileStatus, onChoose: chooseProfile,
              iconStyle: profileIconStyle, onChooseIconStyle: chooseIconStyle, onSignOut: signOut, signingOut,
            }}
            teams={{ userId: profileUser.id, onOpenTeam, onCreateTeam }}
            appearance={{ theme, onChooseTheme }}
            collections={collections}
          />
        </Suspense>
        </ErrorBoundary>
      )}
    </header>
    </>
  );
}

export default memo(AppHeader);
