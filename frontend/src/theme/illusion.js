/*
  1º de abril no tema do Zoroark: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em ./sheetQuotes, que só a
  ficha carrega.
  Quem fala é o vocalista de uma banda de rock, que mente no 1º de abril. As falas brincam com nomes de músicas do Lvcas
  (Ilusão, E Se?, Uroboros, Mea Culpa), nunca com as letras.
*/
export const ILLUSION_THEME = 'zoroark';

export const ILLUSION_COPY = {
  speaker: 'Vocalista',
  lines: [
    'Achei três resultados. Mentira, não achei nenhum.',
    'Jurava que estava aqui. Era ilusão.',
    'E se você tentar outro nome?',
    'Procurei em círculos e voltei para o começo.',
  ],
  notFound: { title: 'Esta página era ilusão', description: 'A parede caiu, e atrás dela não tinha nada.', action: 'Voltar ao palco' },
  networkError: 'Mea culpa: a conexão caiu',
  favorite: (name) => `${name} está nos favoritos, e isso não é mentira.`,
  joined: (name, place) => `${name} entrou no time (${place}). A banda agradece.`,
  full: (size) => `O time já tem ${size} Pokémon. A van da turnê está lotada.`,
  saved: 'Build salva. Saiu no primeiro take.',
};
