import { memo } from 'react';
import { TYPE_ICON_PATHS } from './typeIconPaths';

/** Ícone do tipo na cor do texto (currentColor); null para um tipo sem ícone. Decorativo: o nome vem de quem usa. */
function TypeIcon({ type, className = '' }) {
  const paths = TYPE_ICON_PATHS[type];
  if (!paths) return null;
  return (
    <svg viewBox="0 0 512 512" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      {paths.map((d) => <path key={d} d={d} fillRule="evenodd" clipRule="evenodd" />)}
    </svg>
  );
}

export default memo(TypeIcon);
