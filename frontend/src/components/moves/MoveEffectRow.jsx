import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { fetchMoveInfo } from '../../services/api';

const LANGUAGE_NOTE = { en: 'texto em inglês' };

/** Botão que abre e fecha a linha do efeito logo abaixo do golpe (aria-expanded/aria-controls). */
export function MoveEffectToggle({ label, open, panelId, onToggle }) {
  const text = `${open ? 'Esconder' : 'Ver'} o efeito de ${label}`;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={text}
      title={text}
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-umber transition-colors hover:bg-olive/15 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
    >
      <ChevronDown className={`h-4 w-4 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );
}

/**
 * Linha com o efeito curto do golpe, carregado da PokéAPI quando abre: em português ou, sem ele, em inglês com a nota
 * do idioma.
 */
export function MoveEffectRow({ id, slug, columns }) {
  const [state, setState] = useState({ status: 'loading', effect: null });
  useEffect(() => {
    let active = true;
    fetchMoveInfo(slug)
      .then((info) => active && setState({ status: 'ready', effect: info.shortEffect ?? info.effect ?? null }))
      .catch(() => active && setState({ status: 'error', effect: null }));
    return () => { active = false; };
  }, [slug]);

  const { status, effect } = state;
  return (
    <tr id={id} className="bg-olive/10">
      <td colSpan={columns} className="px-3 pb-3 pt-0 font-reading text-[13px] leading-snug text-ink-soft" aria-live="polite">
        {status === 'loading' && 'Carregando o efeito...'}
        {status === 'error' && 'Não foi possível carregar o efeito agora.'}
        {status === 'ready' && !effect && 'Sem descrição do efeito na PokéAPI.'}
        {status === 'ready' && effect && (
          <>
            <span lang={effect.lang}>{effect.text}</span>
            {LANGUAGE_NOTE[effect.lang] && <span className="ml-1.5 text-xs italic text-umber">({LANGUAGE_NOTE[effect.lang]})</span>}
          </>
        )}
      </td>
    </tr>
  );
}
