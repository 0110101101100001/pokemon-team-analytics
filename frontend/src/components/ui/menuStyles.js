// Aparência comum dos menus suspensos (Radix DropdownMenu): a mesma caixa e os mesmos itens em todo o site.

/** A caixa do menu. Fica acima das janelas (z-[85]): um menu aberto dentro da ficha aparece por cima dela. */
export const MENU_CONTENT =
  'z-[85] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-sm border-[1.5px] border-ink bg-surface py-1 shadow-hard-sm focus:outline-none';

/** Um item: 36px de altura mínima (44px no celular), destaque no foco do teclado e no hover. */
export const MENU_ITEM =
  'flex min-h-9 w-full cursor-pointer select-none items-center gap-2 px-3 py-1.5 text-left font-reading text-sm text-ink outline-none transition-colors data-[highlighted]:bg-surface-2 data-[disabled]:cursor-default data-[disabled]:opacity-50 max-sm:min-h-11';
