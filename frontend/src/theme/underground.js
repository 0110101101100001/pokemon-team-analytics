/*
  Memórias do Subsolo (Dostoiévski, 1864) no tema do Chandelure, agosto: os textos (quem os usa é ./themeCopy). As falas da
  ficha ficam em ./sheetQuotes, que só a ficha carrega; as batidas no assoalho, em ./themeSound.
  Sem spoiler: só a Parte I, em que ninguém faz nada. De lá vêm o despeito, os quarenta anos escutando por uma fresta do
  assoalho, o muro de pedra e as duas vezes dois que podiam ser cinco.
*/
export const UNDERGROUND_THEME = 'chandelure';

export const UNDERGROUND_COPY = {
  speaker: 'Homem do subsolo',
  // Rancoroso, falando com uma plateia que não existe.
  lines: [
    'Nada, senhores. E estou satisfeito.',
    'Eu sei onde está. Não digo, por despeito.',
    'Procurei só para provar que não havia.',
    'Se houvesse resultado, eu discordaria dele.',
    'Quarenta anos na fresta e nada desse nome.',
    'Tente outro nome, senhores. Ou não tente.',
  ],
  // O par da 404 do Nickit, em que o computador da nave pergunta quanto é dois mais dois.
  notFound: { title: 'Duas vezes dois são cinco', description: 'Este endereço existe tanto quanto essa conta.', action: 'Quatro, que seja' },
  networkError: 'O muro não respondeu',
  favorite: (name) => `Não que eu me importe: ${name} está nos favoritos.`,
  joined: (name, place) => `Desceu mais um: ${name} entrou no time (${place}).`,
  full: (size) => `Não cabe mais ninguém aqui embaixo: o time já tem ${size} Pokémon.`,
  saved: 'Build salva. A contragosto.',
};
