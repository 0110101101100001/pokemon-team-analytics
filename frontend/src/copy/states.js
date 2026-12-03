// Textos dos estados vazios, de erro e da página 404 (EmptyState). Valores provisórios, curtos e neutros: o autor do
// site reescreve aqui, sem mexer nos componentes. `action` é o rótulo do botão; `null` = estado sem botão.
// `{sugestao}` é trocado pelo nome sugerido pela busca.
export const STATES = {
  pokedexSearch: {
    title: 'Nenhum Pokémon encontrado',
    description: 'A busca e os filtros juntos não deixam ninguém.',
    action: 'Limpar busca e filtros',
  },
  pokedexSuggestion: {
    title: 'Nenhum Pokémon com esse nome',
    description: 'Quis dizer {sugestao}?',
    action: 'Limpar busca e filtros',
  },
  favorites: {
    title: 'Nenhum favorito ainda',
    description: 'Use o coração na ficha ou no card de um Pokémon para guardar aqui.',
    action: 'Explorar a Pokédex',
  },
  history: {
    title: 'Histórico vazio',
    description: 'As fichas que você abrir aparecem aqui.',
    action: 'Explorar a Pokédex',
  },
  teams: {
    title: 'Nenhum time salvo',
    description: 'Monte um time no Team Builder e salve para voltar a ele depois.',
    action: 'Criar um time',
  },
  builds: {
    title: 'Nenhuma build salva',
    description: 'Salve builds pela Calculadora, pelo Team Builder ou pelas builds da Smogon na ficha.',
    action: 'Abrir a Calculadora',
  },
  buildsFiltered: {
    title: 'Nenhuma build com esse filtro',
    description: 'Tente outro Pokémon ou limpe o filtro.',
    action: null,
  },
  dexSearch: {
    title: 'Nenhum Pokémon encontrado',
    description: 'Nenhum Pokémon com esse nome ou número.',
    action: null,
  },
  league: {
    title: 'Nenhum treinador encontrado',
    description: 'Os filtros juntos não deixam nenhuma batalha.',
    action: 'Limpar filtros',
  },
  moves: { title: 'Nenhum golpe encontrado', description: 'Tente outro tipo, outra categoria ou só parte do nome.', action: 'Limpar filtros' },
  contest: { title: 'Nenhum golpe de Concurso encontrado', description: 'Tente outra categoria, outro tipo ou só parte do nome.', action: 'Limpar filtros' },
  specialMoves: { title: 'Nenhum golpe especial encontrado', description: 'Tente outro tipo ou só parte do nome.', action: 'Limpar filtros' },
  abilities: { title: 'Nenhuma habilidade encontrada', description: 'Tente outra geração ou só parte do nome.', action: null },
  items: { title: 'Nenhum item encontrado', description: 'Tente outro grupo, outra categoria ou só parte do nome.', action: 'Limpar filtros' },
  berries: { title: 'Nenhuma Berry encontrada', description: 'Tente outra função, outro tipo ou só parte do nome.', action: 'Limpar filtros' },
  machines: { title: 'Nenhuma TM encontrada', description: 'Tente outro jogo ou outro tipo de golpe.', action: 'Limpar filtros' },
  megas: { title: 'Nenhuma Mega encontrada', description: 'Tente outro tipo ou só parte do nome.', action: 'Limpar filtros' },
  gmax: { title: 'Nenhuma forma Gigantamax encontrada', description: 'Tente outro tipo, só parte do nome ou o golpe G-Max.', action: 'Limpar filtros' },
  networkError: {
    title: 'Não deu para carregar',
    description: 'A conexão falhou ou o servidor não respondeu.',
    action: 'Tentar de novo',
  },
  notFound: {
    title: 'Página não encontrada',
    description: 'Este endereço não leva a nenhuma página do site.',
    action: 'Ir para a Pokédex',
    searchLabel: 'Buscar um Pokémon',
    searchPlaceholder: 'Nome ou número',
    searchSubmit: 'Buscar',
  },
};

/** Texto de um estado, com `{sugestao}` preenchido. Chave desconhecida cai no de erro. */
export function stateCopy(key, values = {}) {
  const copy = STATES[key] ?? STATES.networkError;
  const fill = (text) => text?.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match) ?? null;
  return { ...copy, title: fill(copy.title), description: fill(copy.description) };
}
