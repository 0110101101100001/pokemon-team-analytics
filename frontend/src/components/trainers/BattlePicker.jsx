import { useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { BATTLE_GROUPS } from '../../utils/trainers';

// Acima disso os chips ocupariam linhas demais: vira um seletor com setas e menu.
const MAX_CHIPS = 6;

const SUBTITLE = 'font-reading text-xs font-semibold text-ink-soft';
const ACTIVE = 'border-accent bg-accent/10 text-ink';
const IDLE = 'border-ink/35 text-ink hover:border-ink';

const groupsOf = (entries) => BATTLE_GROUPS
  .map((group) => ({ ...group, entries: entries.filter((entry) => entry.grupo === group.id) }))
  .filter((group) => group.entries.length > 0);

/** Rótulo curto e, embaixo, o local no original (inglês), cortado com reticências. */
function EntryText({ entry }) {
  return (
    <>
      <span className="block truncate font-reading text-sm font-semibold leading-tight">{entry.label}</span>
      <span className="block truncate font-reading text-xs leading-tight text-ink-soft">{entry.local ?? ' '}</span>
    </>
  );
}

/**
 * Chips agrupados ("Batalhas principais", "Revanches", "Pós-jogo"), todos com a mesma altura e largura mínima.
 * As setas andam entre os chips (um só ponto de Tab: o chip ativo).
 */
function BattleChips({ entries, value, onChange }) {
  const refs = useRef(new Map());
  const move = (event, index) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const next = entries[(index + step + entries.length) % entries.length];
    onChange(next.key);
    refs.current.get(next.key)?.focus();
  };

  return (
    <div className="space-y-2.5" data-arrow-keys>
      {groupsOf(entries).map((group) => (
        <div key={group.id} role="group" aria-label={group.title} className="space-y-1.5">
          <h4 className={SUBTITLE}>{group.title}</h4>
          <div className="flex flex-wrap gap-2">
            {group.entries.map((entry) => {
              const selected = entry.key === value;
              return (
                <button
                  key={entry.key}
                  ref={(node) => (node ? refs.current.set(entry.key, node) : refs.current.delete(entry.key))}
                  type="button"
                  aria-pressed={selected}
                  tabIndex={selected ? 0 : -1}
                  title={entry.local ?? undefined}
                  onClick={() => onChange(entry.key)}
                  onKeyDown={(event) => move(event, entries.indexOf(entry))}
                  className={`h-12 w-[11rem] max-w-full cursor-pointer rounded-sm border-[1.5px] px-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text max-sm:min-h-11 ${selected ? ACTIVE : IDLE}`}
                >
                  <EntryText entry={entry} />
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Mais de 6 batalhas: "‹ [1ª batalha ▾] ›", com o menu agrupado (Radix DropdownMenu). ←/→ no botão trocam a batalha. */
function BattleSelect({ entries, value, onChange }) {
  const [open, setOpen] = useState(false);
  const index = Math.max(0, entries.findIndex((entry) => entry.key === value));
  const current = entries[index];
  const step = (delta) => onChange(entries[(index + delta + entries.length) % entries.length].key);

  const onTriggerKey = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  };

  const arrow = 'inline-flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/35 text-ink transition-colors hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text';

  return (
    <div className="relative flex items-stretch gap-2" data-arrow-keys>
      <button type="button" onClick={() => step(-1)} aria-label="Batalha anterior" className={arrow}>
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenu.Trigger
          aria-label={`Batalha: ${current.label}${current.local ? `, ${current.local}` : ''} (${index + 1} de ${entries.length})`}
          onKeyDown={onTriggerKey}
          className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm border-[1.5px] px-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:max-w-[22rem] ${ACTIVE}`}
        >
          <span className="min-w-0 flex-1"><EntryText entry={current} /></span>
          <span className="shrink-0 font-reading text-xs tabular-nums text-ink-soft">{index + 1}/{entries.length}</span>
          <ChevronDown className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            collisionPadding={12}
            aria-label="Batalhas"
            // ← → dentro do menu não trocam o treinador da ficha.
            data-arrow-keys
            className="z-[85] max-h-[min(17rem,var(--radix-dropdown-menu-content-available-height))] w-[var(--radix-dropdown-menu-trigger-width)] min-w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto rounded-md border-[1.5px] border-ink bg-surface p-1.5 shadow-panel focus:outline-none"
          >
            <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
              {groupsOf(entries).map((group) => (
                <DropdownMenu.Group key={group.id} aria-label={group.title}>
                  <DropdownMenu.Label className={`${SUBTITLE} px-2.5 pb-1 pt-2`}>{group.title}</DropdownMenu.Label>
                  {group.entries.map((entry) => (
                    <DropdownMenu.RadioItem
                      key={entry.key}
                      value={entry.key}
                      className="block min-h-11 w-full cursor-pointer select-none rounded-sm border-l-[3px] border-transparent px-2.5 py-1.5 text-left outline-none transition-colors data-[highlighted]:bg-ink/[0.07] data-[state=checked]:border-accent data-[state=checked]:bg-accent/10"
                    >
                      <EntryText entry={entry} />
                    </DropdownMenu.RadioItem>
                  ))}
                </DropdownMenu.Group>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <button type="button" onClick={() => step(1)} aria-label="Próxima batalha" className={arrow}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Escolha da batalha na ficha do treinador: chips com até 6 batalhas, seletor compacto acima disso. */
export default function BattlePicker({ entries, value, onChange }) {
  if (entries.length <= 1) return null;
  // Nos chips, os subtítulos dos grupos ("Batalhas principais"…) já fazem de título.
  if (entries.length <= MAX_CHIPS) {
    return <section aria-label="Batalhas"><BattleChips entries={entries} value={value} onChange={onChange} /></section>;
  }
  return (
    <section className="space-y-2">
      <h3 className="font-reading text-xs font-semibold text-ink-soft">Batalhas</h3>
      <BattleSelect entries={entries} value={value} onChange={onChange} />
    </section>
  );
}
