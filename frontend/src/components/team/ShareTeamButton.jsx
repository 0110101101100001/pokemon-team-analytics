import { memo, useEffect, useRef, useState } from 'react';
import { Check, Link2, Loader2 } from 'lucide-react';
import { SHARE_MAX_LENGTH, SHARE_PARAM, encodeTeam } from '../../utils/teamShare';
import { formatHash } from '../../navigation/hashRoute';

const FEEDBACK_MS = 2000;
const LABELS = { idle: 'Copiar link', working: 'Gerando...', done: 'Link copiado!', error: 'Não foi possível copiar', long: 'Time grande demais' };

/** Copia um link que abre o time em montagem, com os sets, em qualquer navegador. Nada vai para o banco. */
function ShareTeamButton({ team, disabled = false, className }) {
  const [state, setState] = useState('idle');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    setState('working');
    let next = 'done';
    try {
      const code = await encodeTeam(team);
      if (code.length > SHARE_MAX_LENGTH) next = 'long';
      else {
        const hash = formatHash(['times'], new URLSearchParams({ [SHARE_PARAM]: code }));
        await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}${hash}`);
      }
    } catch (error) {
      console.warn('Link do time não copiado:', error);
      next = 'error';
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), FEEDBACK_MS);
  };

  const Icon = state === 'working' ? Loader2 : state === 'done' ? Check : Link2;
  return (
    <button type="button" onClick={share} disabled={disabled || state === 'working'} className={className}>
      <Icon className={`h-4 w-4 ${state === 'working' ? 'animate-spin' : ''}`} aria-hidden="true" />
      <span aria-live="polite">{LABELS[state]}</span>
    </button>
  );
}

export default memo(ShareTeamButton);
