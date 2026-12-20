// Meta real do OU (outubro/2026, os 34 mais usados) para os testes que precisam de um tier de verdade.
// Só os testes importam este arquivo.
import pokedexIndex from '../../data/pokedex-index.json';
import { buildPokedexEntries } from '../pokedex';
import ouFixture from './gen9ou-2026-10.json';

const resources = (entries, resource) => entries.map(([id, name]) => ({ name, url: `https://pokeapi.co/api/v2/${resource}/${id}/` }));

/** A pool inteira da Pokédex, como o app monta. */
export const OU_POOL = buildPokedexEntries({
  pokemon: resources(pokedexIndex.pokemon, 'pokemon'),
  species: resources(pokedexIndex.species, 'pokemon-species'),
  typeIndex: new Map(Object.entries(pokedexIndex.types).map(([id, types]) => [Number(id), types])),
});

/** As linhas de uso da Smogon, no formato de buildMeta. */
export const OU_ROWS = ouFixture.rows;
