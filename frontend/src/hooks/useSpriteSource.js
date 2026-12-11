import { useState } from 'react';
import { originalImageUrl, spriteRawUrl } from '../services/sprites';

/** Ordem de tentativa de uma URL: ela, a original (se veio reduzida pelo wsrv.nl) e a mesma no GitHub. */
function attemptsFor(src) {
  const original = originalImageUrl(src);
  return [...new Set([src, original, spriteRawUrl(original)].filter(Boolean))];
}

/**
 * O sprite pela CDN e, se ela recusar (o jsDelivr nega com 403 o que ainda não tem em cache, ver spriteRawUrl), pelo
 * GitHub; uma imagem reduzida (resizedImageUrl) tenta antes a original. Devolve [url atual ou null quando todas
 * falharam, onError].
 */
export function useSpriteSource(src) {
  const [attempt, setAttempt] = useState({ src, index: 0 });
  const index = attempt.src === src ? attempt.index : 0;
  const attempts = attemptsFor(src);
  const onError = () => setAttempt({ src, index: index + 1 });
  return [attempts[index] ?? null, onError];
}
