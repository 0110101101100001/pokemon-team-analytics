export const RULESETS = [
  { value: 'smogon', label: 'Smogon' },
  { value: 'champions', label: 'Champions' },
];

/** Smogon | Champions: um bloco com divisórias e a opção ativa tingida. */
export default function RulesetToggle({ value, onChange, label = 'Fonte dos dados competitivos', className = '' }) {
  return (
    <span
      role="group"
      aria-label={label}
      className={`inline-flex shrink-0 divide-x-[1.5px] divide-line-strong overflow-hidden rounded-sm border-[1.5px] border-line-strong ${className}`}
    >
      {RULESETS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-9 cursor-pointer px-3 font-reading text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paint-cobalt ${
            value === option.value ? 'bg-accent/15 font-semibold text-ink' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </span>
  );
}
