import { forwardRef, memo } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowLeftRight, Lock, LockOpen } from 'lucide-react';
import { thumbnailSpriteUrl } from '../../../services/api';
import { formatSlug } from '../../../utils/filters';
import { MENU_CONTENT, MENU_ITEM } from '../../ui/menuStyles';

/** Sprite de um membro do esboço como botão: cadeado quando fixo, selo "seu" quando veio do rascunho. */
const MemberSlot = forwardRef(function MemberSlot({ member, menuOpen, changed, onOpenMenu, onCloseMenu, onToggleLock, onSwap }, ref) {
  const name = formatSlug(member.pokemon.name);
  return (
    <li className="relative flex min-w-0 flex-col items-center gap-0.5">
      <DropdownMenu.Root open={menuOpen} onOpenChange={(open) => (open ? onOpenMenu() : onCloseMenu())} modal={false}>
      <DropdownMenu.Trigger
        ref={ref}
        data-sketch-slot
        aria-label={`${name}${member.fromSeed ? ' (seu rascunho)' : ''}${member.locked ? ', fixo' : ''}: abrir ações`}
        className={`relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-sketch border transition-[box-shadow,border-color] focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt sm:h-14 sm:w-14 ${
          member.fromSeed ? 'border-dashed border-umber/35 bg-transparent' : 'border-ink/25 bg-paper shadow-card'
        } ${member.locked ? 'ring-1 ring-umber/40' : 'hover:border-ink/55'} ${changed ? 'motion-safe:animate-pulse ring-2 ring-olive' : ''}`}
      >
        <img
          src={thumbnailSpriteUrl(member.pokemon.id)}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          decoding="async"
          className={`h-11 w-11 object-contain sm:h-12 sm:w-12 ${member.fromSeed ? 'opacity-60 grayscale-[30%]' : ''}`}
        />
        {member.locked && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-umber text-paper shadow" aria-hidden="true">
            <Lock className="h-3 w-3" />
          </span>
        )}
        {member.fromSeed && (
          <span className="absolute -bottom-1.5 rounded-sm bg-umber px-1.5 font-hand text-xs leading-4 text-paper">Seu</span>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        {/* O foco ao fechar fica com o esboço: volta ao sprite (onCloseMenu) ou vai para o painel de troca. */}
        <DropdownMenu.Content
          align="center"
          sideOffset={4}
          collisionPadding={8}
          aria-label={`Ações para ${name}`}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className={`${MENU_CONTENT} w-44`}
        >
          <DropdownMenu.Item onSelect={onToggleLock} className={MENU_ITEM}>
            {member.locked ? <LockOpen className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
            {member.locked ? 'Destravar' : 'Fixar'}
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onSwap} disabled={member.locked} className={MENU_ITEM}>
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            Trocar…
          </DropdownMenu.Item>
          {member.locked && <p className="px-3 pb-1 font-reading text-xs text-ink-soft">Destrave para trocar</p>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <span className={`w-full truncate text-center font-serif text-xs ${member.fromSeed ? 'text-smeargle-textDim/70' : 'font-semibold text-smeargle-text'}`}>
        {name}
      </span>
    </li>
  );
});

export default memo(MemberSlot);
