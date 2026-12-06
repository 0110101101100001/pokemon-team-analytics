import { memo } from 'react';
import { Search } from 'lucide-react';

/** "Buscar" no header: abre a busca do site inteiro (também pelo Ctrl+K). */
function SearchButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label="Buscar no site (Ctrl+K)" aria-haspopup="dialog" className="header-text-link">
      <Search className="header-action-icon h-4 w-4" aria-hidden="true" />
      <span className="header-action-label">Buscar</span>
    </button>
  );
}

export default memo(SearchButton);
