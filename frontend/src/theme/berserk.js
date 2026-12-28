/*
  Berserk (Kentaro Miura) no tema do Haxorus: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em
  ./sheetQuotes, que só a ficha carrega.
  Quem fala é o Espadachim Negro: poucas palavras e nenhuma paciência. Sem spoiler: nada do que acontece no Eclipse nem de
  quem faz o quê.
*/
export const BERSERK_THEME = 'haxorus';

export const BERSERK_COPY = {
  speaker: 'Espadachim Negro',
  lines: [
    'Esse já foi cortado da lista.',
    'Procurei na névoa. Só achei névoa.',
    'Nome errado. Levante e tente de novo.',
    'Nem o destino escreveu esse nome.',
    'Cem resultados eu enfrento. Zero não tem graça.',
    'O elfo jurou que sabia. Não sabia.',
  ],
  // O mesmo corte da logo.
  notFound: { title: 'Página cortada ao meio', description: 'A outra metade ninguém encontrou.', action: 'Seguir viagem' },
  networkError: 'A conexão foi partida ao meio',
  favorite: (name) => `Mais um no bando: ${name} está nos favoritos.`,
  joined: (name, place) => `Juramento feito: ${name} entrou no time (${place}).`,
  full: (size) => `O time já tem ${size} Pokémon. O bando está completo.`,
  saved: 'Build salva. Aguenta cem batalhas.',
};
