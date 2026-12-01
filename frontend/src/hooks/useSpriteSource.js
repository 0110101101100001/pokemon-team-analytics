import { useState } from 'react';
import { spriteRawUrl } from '../services/sprites';

/**
 * O sprite pela CDN e, se ela recusar (o jsDelivr nega com 403 o que ainda não tem em cache, ver spriteRawUrl), pelo
 * GitHub. Devolve [url atual ou null quando as duas falharam, onError].
 */
export function useSpriteSource(src) {
  const [attempt, setAttempt] = useState({ src, fallback: false, failed: false });
  const current = attempt.src === src ? attempt : { src, fallback: false, failed: false };
  const raw = spriteRawUrl(src);
  const onError = () => setAttempt(current.fallback || !raw ? { ...current, failed: true } : { src, fallback: true, failed: false });
  if (current.failed) return [null, onError];
  return [current.fallback ? raw : src, onError];
}
