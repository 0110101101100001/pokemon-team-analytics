import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { MENU_CONTENT, MENU_ITEM } from '../ui/menuStyles';

/**
 * Menu "…" da ficha (Radix DropdownMenu): ações secundárias. Fecha ao clicar fora, com Esc (sem fechar a ficha
 * junto) e depois de escolher um item; ↑ ↓ andam pelos itens e o menu muda de lado perto da borda da tela.
 * `items`: [{ key, label, icon, pressed, disabled, hint, className, onSelect }]. `hint` aparece embaixo do nome (o
 * motivo de um item desativado, por exemplo): uma dica só no passar do mouse não chega ao celular.
 * `className` de um item permite escondê-lo onde a ação já aparece como botão (ex.: 'lg:hidden').
 */
export default function ActionsMenu({ items, buttonClassName, label = 'Mais ações' }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={label} title={label} className={buttonClassName}>
        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          aria-label={label}
          // ← → ficam com o menu, sem trocar de Pokémon na ficha por trás dele.
          data-arrow-keys
          className={`${MENU_CONTENT} min-w-48`}
        >
          {items.map(({ key, label: itemLabel, icon: Icon, pressed, disabled, hint, className = '', onSelect }) => {
            const inner = (
              <>
                {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="min-w-0">
                  {itemLabel}
                  {hint && <span className="block text-xs font-normal text-ink-soft">{hint}</span>}
                </span>
              </>
            );
            const itemClass = `${MENU_ITEM} ${pressed ? 'font-semibold' : ''} ${className}`;
            return pressed === undefined ? (
              <DropdownMenu.Item key={key} disabled={disabled} onSelect={onSelect} className={itemClass}>
                {inner}
              </DropdownMenu.Item>
            ) : (
              <DropdownMenu.CheckboxItem key={key} checked={pressed} disabled={disabled} onSelect={onSelect} className={itemClass}>
                {inner}
              </DropdownMenu.CheckboxItem>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
