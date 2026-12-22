import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { fetchMoveInfo } from '../../services/api';
import { queryClient } from '../../services/queryClient';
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
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-muted transition-colors hover:bg-accent/15 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-paint-cobalt"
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
  const { data: info, isPending } = useQuery({ queryKey: ['move-info', slug], queryFn: () => fetchMoveInfo(slug) }, queryClient);
  const translation = useEffectTranslation('move');
  const original = info?.shortEffect ?? info?.effect ?? null;
  const translated = original?.lang === 'en' ? translation.translate(slug, { chance: info.effectChance }) : null;
  const effect = translated ?? original;
  const canTranslate = original?.lang === 'en' && (translated || !translation.on);
  return (
    <tr id={id} className="bg-accent/10">
      <td colSpan={columns} className="px-3 pb-3 pt-0 font-reading text-[13px] leading-snug text-ink-soft" aria-live="polite">
        {isPending && 'Carregando o efeito...'}
        {!isPending && !info && 'Não foi possível carregar o efeito agora.'}
        {info && !effect && 'Sem descrição do efeito na PokéAPI.'}
        {effect && (
          <>
            <span lang={effect.lang}>{effect.text}</span>
            {canTranslate ? (
              <EffectTranslationToggle on={Boolean(translated)} onToggle={translation.toggle} className="ml-1.5 align-middle" />
            ) : (
              LANGUAGE_NOTE[effect.lang] && <span className="ml-1.5 text-xs text-muted">({LANGUAGE_NOTE[effect.lang]})</span>
            )}
          </>
        )}
        {flags && <span className="mt-1 block text-muted">Marcas: {flags}</span>}
      </td>
    </tr>
  );
}
