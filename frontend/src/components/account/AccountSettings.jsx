import { Fragment, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookCheck, BookMarked, ChevronLeft, ChevronRight, Database, Heart, History, Palette, ShieldCheck, SlidersHorizontal, Swords,
  UserRound, X,
} from 'lucide-react';
import ProfilePanel from '../profile/ProfilePanel';
import SavedTeamsPanel from './SavedTeamsPanel';
import MyBuilds from '../builds/MyBuilds';
import AppearancePanel from './AppearancePanel';
import PreferencesPanel from './PreferencesPanel';
import SecurityPanel from './SecurityPanel';
import DataPanel from './DataPanel';
import DexPanel from './DexPanel';
import { FavoritesPanel, HistoryPanel } from './CollectionPanels';
import { trapFocus, useModalBehavior } from '../../hooks/useModalBehavior';
import { ACCOUNT_TABS } from './accountTabs';

const TAB_ICONS = {
  perfil: UserRound,
  favoritos: Heart,
  dex: BookCheck,
  historico: History,
  times: Swords,
  builds: BookMarked,
  preferencias: SlidersHorizontal,
  aparencia: Palette,
  seguranca: ShieldCheck,
  dados: Database,
};

/**
 * Configurações da conta: Perfil, Favoritos, Histórico, Times e Builds salvos, Preferências, Aparência, Segurança e
 * Meus dados. Navegação lateral no desktop. No celular (abaixo de md) o modal ocupa a tela inteira e funciona como as
 * configurações do sistema: a lista de seções e, ao tocar em uma, a seção sozinha com um botão de voltar para a lista.
 * A aba aberta mora no endereço (App), então o link `?conta=aparencia` abre direto nela. Ao fechar, o foco volta
 * ao avatar do header (`returnFocusRef`).
 */
export default function AccountSettings({
  tab, startAtMenu = false, onTabChange, onClose, returnFocusRef, account, profile, teams, appearance, collections,
}) {
  const ids = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const tabRefs = useRef(new Map());
  // Só no celular: a lista de seções no lugar da seção aberta. Abre nela com `startAtMenu` ("Configurações da conta",
  // no menu do avatar); os atalhos e os links (`?conta=aparencia`) abrem direto na seção pedida.
  const [menuOpen, setMenuOpen] = useState(startAtMenu);
  useModalBehavior(onClose, closeRef);

  // Declarado depois do useModalBehavior: a limpeza roda depois e o foco termina no avatar.
  useEffect(() => {
    const target = returnFocusRef;
    return () => target?.current?.focus();
  }, [returnFocusRef]);

  const handleTabKeys = useCallback((event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = ACCOUNT_TABS.findIndex((candidate) => candidate.id === tab);
    const next = ACCOUNT_TABS[(index + step + ACCOUNT_TABS.length) % ACCOUNT_TABS.length];
    onTabChange(next.id);
    tabRefs.current.get(next.id)?.focus();
  }, [tab, onTabChange]);

  // Celular: entrar na lista leva o foco à seção aberta; entrar em uma seção, ao botão de voltar (só visível no celular).
  const backRef = useRef(null);
  const focusAfterToggle = useRef(false);
  const toggleMenu = useCallback((open) => {
    focusAfterToggle.current = true;
    setMenuOpen(open);
  }, []);
  useEffect(() => {
    if (!focusAfterToggle.current) return;
    focusAfterToggle.current = false;
    if (menuOpen) tabRefs.current.get(tab)?.focus();
    else if (backRef.current?.getClientRects().length) backRef.current.focus();
  }, [menuOpen, tab]);

  const chooseTab = useCallback((id) => {
    onTabChange(id);
    toggleMenu(false);
  }, [onTabChange, toggleMenu]);
  const currentLabel = ACCOUNT_TABS.find((candidate) => candidate.id === tab)?.label;

  const panelId = `${ids}-painel`;
  const titleId = `${ids}-titulo`;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim animate-fade-in motion-reduce:animate-none md:bg-scrim/80 md:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => trapFocus(event, dialogRef.current)}
        className="relative flex h-dvh w-full max-w-5xl flex-col overflow-hidden paper-card font-reading shadow-panel animate-bubble-pop motion-reduce:animate-none max-md:rounded-none max-md:border-0 max-md:pb-[env(safe-area-inset-bottom)] max-md:pt-[env(safe-area-inset-top)] md:h-[min(92dvh,760px)]"
      >
        <header className="flex shrink-0 items-center gap-2 border-b border-ink/15 px-2 py-2 sm:gap-3 md:px-5 md:py-3">
          {!menuOpen && (
            <button
              ref={backRef}
              type="button"
              onClick={() => toggleMenu(true)}
              aria-label="Voltar para as seções"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink transition-colors hover:bg-ink/5 md:hidden"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
          )}
          <h2 id={titleId} className={`min-w-0 flex-1 truncate font-serif text-xl font-black text-ink sm:text-2xl ${menuOpen ? 'max-md:pl-2' : ''}`}>
            {/* No celular, o título é a seção aberta (ou "Configurações", na lista). */}
            <span className="md:hidden">{menuOpen ? 'Configurações' : currentLabel}</span>
            <span className="max-md:hidden">Configurações da conta</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/60 text-ink transition-colors hover:bg-ink/5 md:h-10 md:w-10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav
            aria-label="Seções da conta"
            className={`overscroll-contain md:w-56 md:shrink-0 md:overflow-y-auto md:border-r md:border-ink/15 md:py-3 ${
              menuOpen ? 'max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto max-md:pb-4' : 'max-md:hidden'
            }`}
          >
            <div
              role="tablist"
              aria-labelledby={titleId}
              onKeyDown={handleTabKeys}
              aria-orientation="vertical"
              className="flex flex-col"
            >
              {ACCOUNT_TABS.map(({ id, label, group }) => {
                const selected = id === tab;
                const Icon = TAB_ICONS[id];
                return (
                  <Fragment key={id}>
                    {group && (
                      <span aria-hidden="true" className="block px-5 pb-1 pt-5 text-xs font-semibold text-brown md:pt-4">
                        {group}
                      </span>
                    )}
                    <button
                      ref={(node) => (node ? tabRefs.current.set(id, node) : tabRefs.current.delete(id))}
                      type="button"
                      role="tab"
                      id={`${ids}-aba-${id}`}
                      aria-selected={selected}
                      aria-controls={panelId}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => chooseTab(id)}
                      className={`relative flex min-h-12 shrink-0 cursor-pointer items-center gap-3 px-5 text-base transition-colors max-md:border-b max-md:border-ink/10 md:min-h-11 md:gap-2 ${
                        selected ? 'font-semibold text-ink' : 'text-ink-soft hover:text-ink max-md:text-ink'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0 md:h-4 md:w-4" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft md:hidden" aria-hidden="true" />
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-2 left-0 w-[3px] bg-accent transition-opacity max-md:hidden ${selected ? 'opacity-100' : 'opacity-0'}`}
                      />
                    </button>
                  </Fragment>
                );
              })}
            </div>
          </nav>

          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${ids}-aba-${tab}`}
            className={`min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4 sm:p-5 ${menuOpen ? 'hidden md:flex' : 'flex'}`}
          >
            {tab === 'perfil' && <ProfilePanel account={account} favorites={collections.favorites} {...profile} />}
            {tab === 'favoritos' && <FavoritesPanel collections={collections} pool={profile.pool} />}
            {tab === 'dex' && <DexPanel pool={profile.pool} />}
            {tab === 'historico' && <HistoryPanel collections={collections} pool={profile.pool} />}
            {tab === 'times' && <SavedTeamsPanel {...teams} />}
            {tab === 'builds' && <MyBuilds userId={profile.userId} pool={profile.pool} />}
            {tab === 'preferencias' && <PreferencesPanel />}
            {tab === 'aparencia' && <AppearancePanel {...appearance} />}
            {tab === 'seguranca' && <SecurityPanel email={account.email} />}
            {tab === 'dados' && <DataPanel userId={profile.userId} email={account.email} onAccountDeleted={profile.onSignOut} />}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
