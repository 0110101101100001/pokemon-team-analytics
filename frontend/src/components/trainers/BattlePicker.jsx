import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { BATTLE_GROUPS } from '../../utils/trainers';

// Acima disso os chips ocupariam linhas demais: vira um seletor com setas e menu.
const MAX_CHIPS = 6;

const SUBTITLE = 'font-reading text-[11px] font-semibold text-ink-soft';
const ACTIVE = 'border-accent bg-accent/10 text-ink';
const IDLE = 'border-ink/35 text-ink hover:border-ink';

const groupsOf = (entries) => BATTLE_GROUPS
  .map((group) => ({ ...group, entries: entries.filter((entry) => entry.grupo === group.id) }))
  .filter((group) => group.entries.length > 0);

/** Rótulo curto e, embaixo, o local no original (inglês), cortado com reticências; o local inteiro fica no title. */
function EntryText({ entry }) {
  return (
    <>
      <span className="block truncate font-reading text-sm font-semibold leading-tight">{entry.label}</span>
      <span className="block truncate font-reading text-xs italic leading-tight text-ink-soft">{entry.local ?? ' '}</span>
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

/** Mais de 6 batalhas: "‹ [1ª batalha ▾] ›", com o menu agrupado. ←/→ no botão trocam a batalha. */
function BattleSelect({ entries, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ids = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef(new Map());
  const index = Math.max(0, entries.findIndex((entry) => entry.key === value));
  const current = entries[index];
  const step = (delta) => onChange(entries[(index + delta + entries.length) % entries.length].key);

  useEffect(() => {
    if (!open) return undefined;
    optionRefs.current.get(value)?.focus();
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, value]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerKey = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onMenuKey = (event) => {
    const keys = entries.map((entry) => entry.key);
    const at = keys.indexOf(document.activeElement?.dataset.key);
    const moves = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: keys.length - 1 };
    if (event.key in moves) {
      event.preventDefault();
      event.stopPropagation();
      optionRefs.current.get(keys[(moves[event.key] + keys.length) % keys.length])?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.stopPropagation();
    }
  };

  const arrow = 'inline-flex h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border-[1.5px] border-ink/35 text-ink transition-colors hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text';

  return (
    <div ref={rootRef} className="relative flex items-stretch gap-2" data-arrow-keys>
      <button type="button" onClick={() => step(-1)} aria-label="Batalha anterior" className={arrow}>
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${ids}-list` : undefined}
        aria-label={`Batalha: ${current.label}${current.local ? `, ${current.local}` : ''} (${index + 1} de ${entries.length})`}
        title={current.local ?? undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKey}
        className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm border-[1.5px] px-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:max-w-[22rem] ${ACTIVE}`}
      >
        <span className="min-w-0 flex-1"><EntryText entry={current} /></span>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-soft">{index + 1}/{entries.length}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <button type="button" onClick={() => step(1)} aria-label="Próxima batalha" className={arrow}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={`${ids}-list`}
          role="listbox"
          aria-label="Batalhas"
          onKeyDown={onMenuKey}
          className="absolute left-[3.25rem] top-[calc(100%+6px)] z-30 max-h-[min(17rem,45vh)] w-[min(22rem,calc(100%-6.5rem))] overflow-y-auto rounded-md border-[1.5px] border-ink bg-surface p-1.5 shadow-panel max-sm:left-0 max-sm:w-full"
        >
          {groupsOf(entries).map((group) => (
            <div key={group.id} role="group" aria-label={group.title}>
              <p className={`${SUBTITLE} px-2.5 pb-1 pt-2`}>{group.title}</p>
              {group.entries.map((entry) => {
                const selected = entry.key === value;
                return (
                  <button
                    key={entry.key}
                    ref={(node) => (node ? optionRefs.current.set(entry.key, node) : optionRefs.current.delete(entry.key))}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-key={entry.key}
                    tabIndex={-1}
                    onClick={() => {
                      onChange(entry.key);
                      close();
                    }}
                    className={`block min-h-11 w-full cursor-pointer rounded-sm border-l-[3px] px-2.5 py-1.5 text-left transition-colors hover:bg-ink/[0.07] focus:outline-none focus-visible:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent-text ${
                      selected ? 'border-accent bg-accent/10' : 'border-transparent'
                    }`}
                  >
                    <EntryText entry={entry} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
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
