import { useEffect, useRef, useState } from 'react';
import { fetchUserBoard, saveUserBoard } from '../../services/userSettings';
import { EMPTY_BOARD, reconcileBoards } from '../../utils/favoritesBoard';

// Espera depois da última mudança antes de gravar: escolher vários Pokémon seguidos vira uma gravação só.
const SAVE_DELAY_MS = 800;

/**
 * Liga o quadro (`store`, o do localStorage) à conta logada. Ao entrar, o quadro da conta substitui o do navegador; se
 * a conta não tem quadro, o do navegador sobe. Depois, cada mudança é gravada na conta, e o localStorage continua
 * como cópia. Visitante fica só com o navegador.
 * Devolve { status, replaced }: status é 'signed-out', 'loading', 'ready', 'error' (a última gravação falhou) ou
 * 'unavailable' (não deu para ler a conta; as mudanças ficam só no navegador);
 * `replaced` é o quadro do navegador que o da conta tirou da tela, para o "Desfazer".
 */
export function useAccountBoard(store, userId) {
  const [status, setStatus] = useState(userId ? 'loading' : 'signed-out');
  const [replaced, setReplaced] = useState(null);
  // O texto do último quadro confirmado na conta: só grava o que for diferente dele.
  const saved = useRef(null);

  useEffect(() => {
    setReplaced(null);
    if (!userId) {
      setStatus('signed-out');
      return undefined;
    }
    let active = true;
    setStatus('loading');
    fetchUserBoard(userId).then((remote) => {
      if (!active) return;
      const { board, replaced: previous } = reconcileBoards(store.get(), remote);
      if (board !== store.get()) store.set(board);
      // Sem quadro na conta, conta como confirmado o quadro vazio: o do navegador sobe se tiver algo, e um navegador
      // vazio não grava um quadro vazio que esconderia, em outro aparelho, um quadro montado antes de entrar.
      saved.current = JSON.stringify(remote ? store.get() : EMPTY_BOARD);
      setReplaced(previous);
      setStatus('ready');
    }).catch((error) => {
      if (!active) return;
      console.warn('Quadro da conta indisponível:', error);
      // Sem ler a conta, não grava: gravar agora poderia apagar o quadro salvo lá.
      setStatus('unavailable');
    });
    return () => { active = false; };
  }, [store, userId]);

  const syncing = status === 'ready' || status === 'error';
  useEffect(() => {
    if (!syncing) return undefined;
    let timer = 0;
    const flush = async () => {
      timer = 0;
      const text = JSON.stringify(store.get());
      if (text === saved.current) return;
      try {
        await saveUserBoard(userId, JSON.parse(text));
        saved.current = text;
        setStatus('ready');
      } catch (error) {
        console.warn('Quadro não salvo na conta:', error);
        setStatus('error');
      }
    };
    flush();
    const unsubscribe = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DELAY_MS);
    });
    return () => {
      unsubscribe();
      // Saindo da aba com uma gravação na espera: grava agora.
      if (timer) {
        clearTimeout(timer);
        flush();
      }
    };
  }, [syncing, store, userId]);

  return { status, replaced };
}
