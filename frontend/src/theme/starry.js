/*
  Noite Estrelada no tema do Heracross: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em ./sheetQuotes, que
  só a ficha carrega.
  Quem fala é o audioguia de um museu, que trata cada Pokémon como obra exposta. Só os quadros de Van Gogh, nada da vida dele.
*/
export const STARRY_THEME = 'heracross';

export const STARRY_COPY = {
  speaker: 'Audioguia',
  lines: [
    'À sua frente, uma parede vazia. Esse nome não está no acervo.',
    'Procurei em todas as salas. Até no depósito.',
    'Esta obra foi emprestada a outro museu. Tente outro nome.',
    'Cuidado com a busca: a tinta ainda está fresca.',
    'Siga para a próxima sala e digite de novo.',
    'Nada por aqui. A lojinha fica à direita.',
  ],
  notFound: { title: 'Moldura vazia', description: 'O quadro deste endereço saiu da parede.', action: 'Voltar à galeria' },
  networkError: 'Acabou a luz no museu',
  favorite: (name) => `${name} foi para a sala dos favoritos.`,
  joined: (name, place) => `${name} entrou no time (${place}). Já está emoldurado.`,
  full: (size) => `O time já tem ${size} Pokémon. Não cabe mais quadro na parede.`,
  saved: 'Build salva e assinada no canto.',
};
