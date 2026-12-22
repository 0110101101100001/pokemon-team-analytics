import { memo } from 'react';
import { TYPE_NAMES } from '../../data/typeChart';
import { useTypeNames } from '../../i18n/typeLanguage';

/**
 * Select de um tipo, com rótulo, nas cores dos chips: cada opção na cor do tipo e o campo fechado na do escolhido
 * (option/select[data-type], index.css). `optional`: a opção vazia é "—"; `exclude`: um tipo que não aparece na lista.
 */
function TypeSelect({ label, value, onChange, optional = false, exclude = null }) {
  const { typeLabel } = useTypeNames();
  return (
    <label className="block min-w-0 flex-1">
      <span className="paper-label">{label}</span>
      <select
        value={value}
        data-type={value || undefined}
        onChange={(event) => onChange(event.target.value)}
        className="paper-field cursor-pointer font-semibold"
      >
        <option value="" className="bg-surface font-normal text-ink">{optional ? '—' : 'Escolha um tipo'}</option>
        {TYPE_NAMES.filter((type) => type !== exclude).map((type) => (
          <option key={type} value={type} data-type={type}>{typeLabel(type)}</option>
        ))}
      </select>
    </label>
  );
}

export default memo(TypeSelect);
