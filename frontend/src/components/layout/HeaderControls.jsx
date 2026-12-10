import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { BrushUnderline, InkMarker } from '../InkDecor';

// Campo de papel, comum à busca e aos selects: fundo transparente e só o sublinhado a tinta, sem caixa.
// No foco o sublinhado engrossa e pega o pistache.
export const FIELD_CLASS =
  'h-11 sm:h-10 lg:h-11 w-full rounded-none border-0 border-b-[1.5px] border-[color:var(--field-border)] bg-transparent text-header-ink [color-scheme:dark] transition-[border-color,border-width] hover:border-header-ink focus:outline-none focus:border-b-[2.5px] focus:border-paint-pistachio';
export const SELECT_CLASS = `${FIELD_CLASS} appearance-none pl-1 pr-6 sm:pr-7 font-reading text-sm font-medium cursor-pointer`;
// O autopreenchimento do navegador pinta o fundo de claro: uma sombra interna no tom médio do header o cobre.
const AUTOFILL_CLASS = 'autofill:shadow-[inset_0_0_0_1000px_var(--header-solid)] autofill:[-webkit-text-fill-color:var(--header-ink)] autofill:[caret-color:var(--header-ink)]';
export const TEXT_INPUT_BASE = `${FIELD_CLASS} ${AUTOFILL_CLASS} pl-7 font-reading text-[15px] placeholder:text-[color:var(--header-placeholder)]`;
// Botão do header: retângulo de contorno, como um carimbo. O fundo é opaco para os respingos não passarem atrás do texto.
export const HEADER_BUTTON_CLASS =
  'relative h-11 sm:h-10 lg:h-11 inline-flex items-center justify-center gap-2 rounded-sm border-[1.5px] border-[color:var(--control-border)] bg-header-solid px-3 font-reading text-sm font-medium text-header-ink transition-colors cursor-pointer hover:border-header-ink hover:bg-[color-mix(in_srgb,var(--header-solid)_82%,#000)] focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-pistachio/70';
export const TEXT_INPUT_CLASS = `${TEXT_INPUT_BASE} pr-3`;
export const OPTION_CLASS = 'bg-header text-header-ink font-reading';
export const ICON_CLASS = 'pointer-events-none absolute top-1/2 -translate-y-1/2 w-4 h-4 text-header-ink/80';

/**
 * Select do header. Sem `value` é um seletor de ação: mostra o `placeholder`, dispara `onChange`
 * e quem recebe o evento devolve o campo ao vazio. Com `value` é um select controlado comum.
 */
// O placeholder é `hidden` e não `disabled`: uma opção disabled selecionada aparece em cinza.
export function HeaderSelect({ label, placeholder, value, onChange, disabled = false, className = 'lg:w-40 lg:shrink-0', children }) {
  const controlled = value !== undefined;
  return (
    <div className={`relative w-full ${className}`}>
      <select
        onChange={onChange}
        aria-label={label}
        disabled={disabled}
        className={`${SELECT_CLASS} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-inner`}
        {...(controlled ? { value } : { defaultValue: '' })}
      >
        {!controlled && <option value="" hidden>{placeholder}</option>}
        {children}
      </select>
      <InkMarker className="pointer-events-none absolute right-1 top-1/2 h-2.5 w-3 -translate-y-1/2 text-header-ink/90 sm:right-1.5" />
    </div>
  );
}

export function HeaderSearch({ label, placeholder, value, onChange, className = 'min-w-0 lg:flex-1' }) {
  return (
    <label data-toolbar-search className={`relative block w-full ${className}`}>
      <Search className={`${ICON_CLASS} left-1`} aria-hidden="true" />
      <input
        type="search"
        className={TEXT_INPUT_CLASS}
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={onChange}
      />
    </label>
  );
}

/** Alternador do header: opções em texto, a ativa marcada por uma pincelada pistache em vez de fundo. */
/** Opções lado a lado. `option.name`: o nome para leitores de tela e o tooltip, quando o `label` da opção é só um ícone. */
export function HeaderSegmented({ label, options, value, onChange, disabled = false, className = 'sm:shrink-0' }) {
  return (
    <div role="group" aria-label={label} className={`flex h-11 items-stretch gap-1 sm:h-10 lg:h-11 ${disabled ? 'opacity-50' : ''} ${className}`}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            aria-label={option.name}
            title={option.name}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`relative flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap disabled:cursor-not-allowed px-2 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-pistachio/70 sm:px-2.5 ${
              selected ? 'font-semibold text-header-ink' : 'text-header-ink hover:underline hover:decoration-header-ink/50 hover:underline-offset-[6px]'
            }`}
          >
            {option.label}
            <BrushUnderline color="var(--header-underline)" active={selected} className="inset-x-1.5 bottom-1 h-[4px] w-[calc(100%-0.75rem)]" />
          </button>
        );
      })}
    </div>
  );
}

/**
 * Select de várias escolhas, no desenho do HeaderSelect: o campo mostra as escolhidas (ou `placeholder`) e abre uma
 * lista de caixas de marcar. Fecha com Esc, ao clicar fora ou quando o foco sai do filtro.
 * `options`: [{ value, label }]; `value`: os valores marcados; `onToggle(value)` liga ou desliga um.
 */
export function HeaderMultiSelect({ label, placeholder, options, value, onToggle, className = 'lg:w-40 lg:shrink-0' }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    // O foco foi parar fora (Tab). Não usa o blur do botão: apertar o mouse em uma opção tira o foco dele antes do
    // clique, e a lista fecharia sem marcar.
    const onFocus = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);

  const chosen = options.filter((option) => value.includes(option.value)).map((option) => option.label);
  const summary = chosen.length === 0 ? placeholder : chosen.length <= 2 ? chosen.join(', ') : `${chosen.length} marcas`;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={chosen.length ? `${label}: ${chosen.join(', ')}` : label}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        className={`${SELECT_CLASS} truncate text-left`}
      >
        {summary}
      </button>
      <InkMarker className="pointer-events-none absolute right-1 top-1/2 h-2.5 w-3 -translate-y-1/2 text-header-ink/90 sm:right-1.5" />
      {open && (
        <div
          id={listId}
          role="group"
          aria-label={label}
          className="absolute right-0 top-full z-50 mt-1 min-w-full rounded-sm border-[1.5px] border-[color:var(--control-border)] bg-header-solid py-1 shadow-lg"
        >
          {options.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-center gap-2 whitespace-nowrap px-3 py-1.5 font-reading text-sm text-header-ink hover:bg-[color-mix(in_srgb,var(--header-solid)_82%,#000)]">
              <input
                type="checkbox"
                checked={value.includes(option.value)}
                onChange={() => onToggle(option.value)}
                className="h-4 w-4 cursor-pointer accent-[color:var(--paint-pistachio)]"
              />
              {option.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
