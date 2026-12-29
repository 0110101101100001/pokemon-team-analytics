/*
  Antes que o Café Esfrie (Toshikazu Kawaguchi) no tema da Eevee, maio: os textos (quem os usa é ./themeCopy). As falas da
  ficha ficam em ./sheetQuotes, que só a ficha carrega; o sino da porta, em ./themeSound.
  Sem spoiler: só a premissa. O café fica em um porão com três relógios que marcam horas diferentes; dá para voltar no tempo,
  mas só para encontrar quem já esteve ali, sem mudar o presente e antes que o café esfrie. As falas são essas regras,
  aplicadas à busca; a 404 é o porão do vizinho (./underground).
*/
export const COFFEE_THEME = 'eevee';

export const COFFEE_COPY = {
  speaker: 'Garçonete',
  lines: [
    'Aqui só dá para encontrar quem já veio ao café.',
    'Voltar no tempo não muda nada. Mudar o filtro, sim.',
    'Três relógios na parede, e nenhum viu esse nome.',
    'Procure de novo, antes que o café esfrie.',
    'A mesa está vazia. Quer tentar outro nome?',
    'Esse ainda não chegou. Sirvo mais um café?',
  ],
  notFound: { title: 'Subsolo errado', description: 'O café é na porta ao lado. Aqui só mora um rabugento.' },
  networkError: 'O café esfriou antes da resposta',
  favorite: (name) => `Mesa reservada: ${name} está nos favoritos.`,
  joined: (name, place) => `Mais uma xícara: ${name} entrou no time (${place}).`,
  full: (size) => `Balcão cheio: o time já tem ${size} Pokémon.`,
  saved: 'Build salva. Ainda está quente.',
  history: 'Só dá para voltar a quem já passou pelo café.',
};
