import { useEffect, useState } from 'react';
import { fetchGenderlessSpecies } from '../services/api';

/** Espécies sem gênero (uma requisição em cache); null enquanto carrega. */
export function useGenderless() {
  const [genderless, setGenderless] = useState(null);
  useEffect(() => {
    let active = true;
    fetchGenderlessSpecies()
      .then((names) => active && setGenderless(names))
      .catch(() => active && setGenderless(new Set()));
    return () => { active = false; };
  }, []);
  return genderless;
}
