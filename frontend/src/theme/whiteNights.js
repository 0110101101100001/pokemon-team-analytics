/*
  Noites Brancas (Dostoiévski, 1848) no tema do Mr. Rime, novembro: os textos (quem os usa é ./themeCopy). As falas da
  ficha ficam em ./sheetQuotes, que só a ficha carrega.
  Sem spoiler: só as primeiras páginas da Primeira Noite. De lá vêm a cidade vazia, porque todo mundo foi para a datcha,
  as casas que o Sonhador trata como amigas (a cor-de-rosa que pintaram de amarelo é a 404) e o chapéu quase tirado para o
  velho do Fontanka, que aqui é o aviso dos favoritos e o chapéu que cumprimenta atrás da grade (ThemeFx).
  O palco é do Mr. Rime, que sapateia.
*/
export const NIGHTS_THEME = 'mr-rime';

export const NIGHTS_COPY = {
  speaker: 'Sonhador',
  lines: [
    'Foi todo mundo para a datcha.',
    'Andei a cidade inteira e não cruzei com ninguém.',
    'Perguntei de casa em casa. Nada.',
    'Conheço todas as casas daqui. Essa, não.',
    'Três dias procurando, e nada.',
    'Devem voltar no fim do verão.',
  ],
  notFound: { title: 'Pintaram esta casa de amarelo', description: 'O endereço era daqui, mas ninguém mais reconhece.' },
  networkError: 'Sem resposta do outro lado do canal',
  favorite: (name) => `Tiro o chapéu: ${name} está nos favoritos.`,
  joined: (name, place) => `Abre a cortina: ${name} entrou no time (${place}).`,
  full: (size) => `Palco cheio: o time já tem ${size} Pokémon.`,
  saved: 'Build salva. Aplausos.',
};
