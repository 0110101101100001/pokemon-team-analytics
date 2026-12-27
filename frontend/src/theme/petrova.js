/*
  Devoradores de Estrelas (Project Hail Mary) no tema do Nickit, março: os textos (quem os usa é ./themeCopy). As falas da
  ficha ficam em ./sheetQuotes, que só a ficha carrega; o acorde, em ./themeSound.
  Sem spoiler: só o começo do livro e o que os trailers mostram. A 404 é a pergunta que o computador da nave faz no começo.
*/
export const PETROVA_THEME = 'nickit';

export const PETROVA_COPY = {
  speaker: 'Rocky',
  // Frases curtas, sem artigo, com "pergunta?" no fim.
  lines: [
    'Filtro ruim, pergunta?',
    'Procura, procura, procura. Nada. Triste.',
    'Humano esqueceu uma letra, pergunta?',
    'Vazio igual espaço. Tenta outra busca.',
    'Menos filtro, mais Pokémon. Boa ideia, pergunta?',
    'Você procura. Eu observo.',
  ],
  notFound: { title: 'Quanto é dois mais dois?', description: 'O computador da nave não conhece este endereço.', action: 'Quatro' },
  networkError: 'Sem sinal da Terra',
  favorite: (name) => `${name} nos favoritos. Amaze! Amaze! Amaze!`,
  joined: (name, place) => `Fist my bump! ${name} entrou no time (${place}).`,
  // Os eridianos contam em base 6.
  full: (size) => `O time já tem ${size} Pokémon. Em eridiano, ${size.toString(6)}.`,
  saved: 'Build salva. Bom, bom, bom.',
};
