import { useEffect, useRef, useState } from 'react';

/**
 * A primeira URL de `sources` que carregar e decodificar, baixada fora da tela. Enquanto nenhuma fica pronta, devolve
 * a última que ficou (em uma troca de shiny, fêmea ou costas, o sprite anterior segue na tela) ou null na primeira vez.
 * Assim a imagem nunca aparece pela metade nem dá lugar ao texto alternativo. `onReady` roda quando uma fica pronta.
 * Devolve { src, pending }: `pending` enquanto as `sources` atuais ainda baixam (falhando todas, deixa de ser).
 */
export function useLoadedSprite(sources, onReady) {
  const [loaded, setLoaded] = useState(null);
  // As sources que já terminaram (com uma pronta ou com todas falhando).
  const [settled, setSettled] = useState(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    let active = true;
    const attempt = (index) => {
      if (!active) return;
      if (index >= sources.length) {
        setSettled(sources);
        return;
      }
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = 'high';
      image.src = sources[index];
      image.decode().then(
        () => {
          if (!active) return;
          setLoaded(sources[index]);
          setSettled(sources);
          onReadyRef.current?.();
        },
        () => attempt(index + 1),
      );
    };
    attempt(0);
    return () => { active = false; };
  }, [sources]);

  return { src: loaded, pending: settled !== sources };
}
