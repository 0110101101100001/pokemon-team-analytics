import { memo, useId, useMemo, useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import { parseShowdown } from '../../utils/builds';
import { TEAM_SIZE } from '../../utils/teamScore';

const PLACEHOLDER = 'Garchomp @ Rocky Helmet\nAbility: Rough Skin\nLevel: 100\nTera Type: Steel\nEVs: 252 HP / 4 Def / 252 Spe\nJolly Nature\n- Stealth Rock\n- Earthquake\n- Dragon Tail\n- Spikes';

/** "Importar do Showdown" do Team Builder: o texto de um time inteiro vira o time em montagem. */
function ImportTeamForm({ replacing, onImport, onClose }) {
  const ids = useId();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => (text.trim() ? parseShowdown(text) : []), [text]);
  const valid = parsed.filter((entry) => entry.errors.length === 0).slice(0, TEAM_SIZE);
  const invalid = parsed.filter((entry) => entry.errors.length > 0);
  const extra = Math.max(0, parsed.length - invalid.length - TEAM_SIZE);

  const submit = async (event) => {
    event.preventDefault();
    if (!valid.length || busy) return;
    setBusy(true);
    try {
      await onImport(valid.map((entry) => entry.build));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="paper-card p-4">
      <label htmlFor={`${ids}-texto`} className="paper-label">Texto do time no Showdown</label>
      <textarea
        id={`${ids}-texto`}
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={10}
        spellCheck={false}
        maxLength={20000}
        placeholder={PLACEHOLDER}
        className="w-full rounded-sm border-[1.5px] border-line-strong bg-surface p-2 font-mono text-xs text-ink"
      />
      {parsed.length > 0 && (
        <div className="mt-2 font-reading text-sm" aria-live="polite">
          <p className="text-ink-soft">{valid.length} de {parsed.length} Pokémon prontos para entrar no time.</p>
          {extra > 0 && <p className="mt-1 text-ink-soft">O time tem no máximo {TEAM_SIZE}: os {extra} últimos ficam de fora.</p>}
          {invalid.map(({ build, errors }, index) => (
            <p key={`${build.species}-${index}`} className="mt-1 flex items-start gap-1.5 text-danger">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {build.species || 'Sem espécie'}: {errors.join(' ')}
            </p>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-outline !min-h-9 !py-1 text-sm">Cancelar</button>
        <button type="submit" disabled={busy || valid.length === 0} className="btn-action !h-9 text-sm">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {replacing ? 'Substituir o time' : 'Importar time'}
        </button>
      </div>
    </form>
  );
}

export default memo(ImportTeamForm);
