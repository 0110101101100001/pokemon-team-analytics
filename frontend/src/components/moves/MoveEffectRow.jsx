import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { fetchMoveInfo } from '../../services/api';
import { useEffectTranslation } from '../../hooks/useEffectTranslation';
import EffectTranslationToggle from '../EffectTranslationToggle';

const LANGUAGE_NOTE = { en: 'texto em inglês' };

/** Botão que abre e fecha as linhas de detalhe logo abaixo do golpe (aria-expanded/aria-controls). */
export function MoveEffectToggle({ label, open, panelId, onToggle }) {
  const text = `${open ? 'Esconder' : 'Ver'} o efeito e quem aprende ${label}`;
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
 * do idioma. `flags`: as marcas do golpe (Contato, Som...), em uma linha embaixo, quando ele tem alguma.
 */
export function MoveEffectRow({ id, slug, columns, flags = '' }) {
  const [state, setState] = useState({ status: 'loading', effect: null, chance: null });
  const translation = useEffectTranslation('move');
  useEffect(() => {
    let active = true;
    fetchMoveInfo(slug)
      .then((info) => active && setState({ status: 'ready', effect: info.shortEffect ?? info.effect ?? null, chance: info.effectChance }))
      .catch(() => active && setState({ status: 'error', effect: null, chance: null }));
    return () => { active = false; };
  }, [slug]);

  const { status, chance } = state;
  const translated = state.effect?.lang === 'en' ? translation.translate(slug, { chance }) : null;
  const effect = translated ?? state.effect;
  const canTranslate = state.effect?.lang === 'en' && (translated || !translation.on);
  return (
    <tr id={id} className="bg-olive/10">
      <td colSpan={columns} className="px-3 pb-3 pt-0 font-reading text-[13px] leading-snug text-ink-soft" aria-live="polite">
        {status === 'loading' && 'Carregando o efeito...'}
        {status === 'error' && 'Não foi possível carregar o efeito agora.'}
        {status === 'ready' && !effect && 'Sem descrição do efeito na PokéAPI.'}
        {status === 'ready' && effect && (
          <>
            <span lang={effect.lang}>{effect.text}</span>
            {canTranslate ? (
              <EffectTranslationToggle on={Boolean(translated)} onToggle={translation.toggle} className="ml-1.5 align-middle" />
            ) : (
              LANGUAGE_NOTE[effect.lang] && <span className="ml-1.5 text-xs text-umber">({LANGUAGE_NOTE[effect.lang]})</span>
            )}
          </>
        )}
        {flags && <span className="mt-1 block text-umber">Marcas: {flags}</span>}
      </td>
    </tr>
  );
}
