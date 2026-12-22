import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase';
import { forgetAccount } from './accountQueries';

/**
 * Sessão da conta e o estado do modal de login, fora do modal: assim ele só é baixado quando abre, e a sessão
 * começa a ser lida junto com os dados da Pokédex, ainda na tela de carregamento.
 * `ready` fica true no primeiro aviso (INITIAL_SESSION). O link de "Esqueci minha senha" entra com uma sessão: em vez
 * de fechar, o modal abre em "Nova senha" (`recovery`).
 */
export function useAuthSession() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const recovering = useRef(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setReady(true);
      if (!nextSession) forgetAccount();
      // O auth-js avisa com PASSWORD_RECOVERY; consumeRecoveryLink cobre o aviso que sai antes da inscrição.
      if (nextSession && (event === 'PASSWORD_RECOVERY' || supabase.auth.consumeRecoveryLink())) {
        recovering.current = true;
        setRecovery(true);
        setOpen(true);
        return;
      }
      if (event === 'SIGNED_IN' && !recovering.current) setOpen(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const openAuth = useCallback(() => setOpen(true), []);
  // Fechar no meio da recuperação desiste dela; a próxima abertura volta ao login.
  const closeAuth = useCallback(() => {
    recovering.current = false;
    setRecovery(false);
    setOpen(false);
  }, []);

  return { session, ready, open, recovery, openAuth, closeAuth };
}
