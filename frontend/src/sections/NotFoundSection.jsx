import { memo, useId, useState } from 'react';
import { Search } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import { DEFAULT_SECTION, sectionHref } from '../navigation/sections';
import { STATES } from '../copy/states';

const COPY = STATES.notFound;
const POKEDEX = { href: sectionHref(DEFAULT_SECTION) };

/** Endereço que não leva a nenhuma seção: o estado da 404, o caminho de volta à Pokédex e um atalho de busca. */
function NotFoundSection({ onSearch }) {
  const [term, setTerm] = useState('');
  const fieldId = useId();
  const submit = (event) => {
    event.preventDefault();
    if (term.trim()) onSearch(term.trim());
  };
  return (
    <EmptyState copy="notFound" role="status" className="py-20" action={POKEDEX} titleAs="h1">
      <form onSubmit={submit} role="search" className="mt-6 flex w-full max-w-sm items-end gap-2">
        <label htmlFor={fieldId} className="min-w-0 flex-1 text-left">
          <span className="mb-1 block font-reading text-sm text-ink-soft">{COPY.searchLabel}</span>
          <input
            id={fieldId}
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={COPY.searchPlaceholder}
            className="paper-field h-11 w-full px-3"
          />
        </label>
        <button type="submit" className="btn-outline h-11">
          <Search className="h-4 w-4" aria-hidden="true" />
          {COPY.searchSubmit}
        </button>
      </form>
    </EmptyState>
  );
}

export default memo(NotFoundSection);
