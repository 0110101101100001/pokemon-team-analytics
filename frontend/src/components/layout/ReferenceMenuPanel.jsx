import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { REFERENCE_GROUP, sectionHref } from '../../navigation/sections';
import { paint } from '../InkDecor';

/**
 * O menu "Referência" montado (Radix DropdownMenu, com os itens como links), carregado no primeiro uso pelo
 * ReferenceMenu de SectionTabs, que passa o gatilho. Monta já aberto. Esc fecha e devolve o foco ao botão, clique
 * fora fecha, ↑↓ andam pelos links.
 */
export default function ReferenceMenuPanel({ trigger, sections: groupSections, activeId }) {
  const [open, setOpen] = useState(true);
  const { label } = REFERENCE_GROUP;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger asChild>{trigger(open)}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label={label}
          className="reference-panel relative z-[60] w-56 rounded-t-[6px] border-[1.5px] border-ink p-1.5 pb-2.5 text-ink animate-fade-in focus:outline-none motion-reduce:animate-none"
        >
          {groupSections.map((section) => {
            const { id, label: name, icon: ItemIcon, pigment } = section;
            const isActive = id === activeId;
            return (
              <DropdownMenu.Item key={id} asChild>
                <a
                  href={sectionHref(section)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-10 select-none items-center gap-2.5 rounded-sm px-3 font-reading text-[15px] outline-none transition-colors data-[highlighted]:bg-ink/[0.07] ${
                    isActive ? 'font-semibold' : ''
                  }`}
                >
                  <ItemIcon className="h-4 w-4 shrink-0" style={{ color: isActive ? paint(pigment) : undefined }} aria-hidden="true" />
                  {name}
                  {isActive && <span className="ml-auto h-2 w-2 rounded-full" style={{ backgroundColor: paint(pigment) }} aria-hidden="true" />}
                </a>
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
