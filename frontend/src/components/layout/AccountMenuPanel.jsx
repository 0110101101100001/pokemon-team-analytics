import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { BookMarked, Loader2, LogOut, Palette, Swords, UserRound } from 'lucide-react';
import ProfilePhoto from '../profile/ProfilePhoto';

// Itens do menu da conta, na ordem: cada um abre o modal das configurações em uma aba (ids de account/accountTabs.js).
// `menu`: no celular abre na lista de seções (no computador, a aba aparece ao lado da lista de qualquer jeito).
const TAB_ITEMS = [
  { tab: 'perfil', label: 'Configurações da conta', icon: UserRound, menu: true },
  { tab: 'times', label: 'Times salvos', icon: Swords },
  { tab: 'builds', label: 'Builds salvas', icon: BookMarked },
  { tab: 'aparencia', label: 'Aparência', icon: Palette },
];

const ITEM_CLASS =
  'flex min-h-10 w-full cursor-pointer select-none items-center gap-2.5 rounded-sm px-3 text-left font-reading text-[15px] text-ink outline-none transition-colors data-[highlighted]:bg-ink/[0.07] data-[disabled]:cursor-wait data-[disabled]:opacity-60 max-sm:min-h-11';

/**
 * O menu da conta montado (Radix DropdownMenu), carregado no primeiro uso pelo AccountMenu, que passa o gatilho e o ▾.
 * Monta já aberto: o toque que o carregou foi o de abrir. Setas ↑↓ e Home/End andam pelos itens; Esc, clique fora e
 * escolher um item fecham, e o foco volta ao avatar.
 */
export default function AccountMenuPanel({ trigger, caret, profileId, iconStyle, account, onOpenAccount, onSignOut, signingOut }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="relative">
      <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
        {caret(open)}

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            collisionPadding={12}
            aria-label="Conta"
            className="z-[85] w-[min(18rem,calc(100vw-1.5rem))] rounded-md border-[1.5px] border-ink bg-surface p-1.5 text-ink shadow-panel animate-fade-in focus:outline-none motion-reduce:animate-none"
          >
            <div className="flex items-center gap-2.5 px-2 pb-2 pt-1">
              <span className="profile-avatar !h-9 !w-9 shrink-0" aria-hidden="true">
                <ProfilePhoto id={profileId} initial={account.initial} iconStyle={iconStyle} />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-serif text-[15px] font-bold text-ink">{account.name}</span>
                {account.email && <span className="block truncate text-xs text-muted">{account.email}</span>}
              </span>
            </div>
            <DropdownMenu.Separator className="mb-1 border-t border-line" />
            {TAB_ITEMS.map(({ tab, label, icon: Icon, menu }) => (
              <DropdownMenu.Item key={tab} onSelect={() => onOpenAccount(tab, { menu })} className={ITEM_CLASS}>
                <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                {label}
              </DropdownMenu.Item>
            ))}
            <DropdownMenu.Separator className="my-1 border-t border-line" />
            <DropdownMenu.Item onSelect={onSignOut} disabled={signingOut} className={ITEM_CLASS}>
              {signingOut ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />}
              Sair
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

