/*
  Tema do Groudon: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em ./sheetQuotes, que só a ficha carrega.
  O traço é o de Borderlands, mas o assunto é o Groudon. Quem fala é um recruta da Equipe Magma, que quer mais terra e menos
  mar e torce para o Inter: o Groudon é colorado e o Kyogre, gremista. É provocação de Gre-Nal, sem ofensa.
*/
export const MAGMA_THEME = 'groudon';

// Vale também para a forma Primal.
const isRival = (name) => name.startsWith('Kyogre');

export const MAGMA_COPY = {
  speaker: 'Recruta colorado',
  lines: [
    'Escavei até o magma. Esse nome não estava lá.',
    'Procurei no vulcão inteiro e perdi as sobrancelhas.',
    'Deve ser coisa da turma de azul. Sempre é.',
    'Nada aqui. Quer que eu acorde o Groudon e pergunte?',
    'Perguntei no Beira-Rio. Com esse nome não joga ninguém.',
    'Só achei terra. Por mim, está ótimo.',
  ],
  notFound: { title: 'Aqui agora é terra firme', description: 'Aumentamos o continente e passamos por cima desta página.', action: 'Voltar para a superfície' },
  networkError: 'Muito sol e nenhum sinal',
  favorite: (name) => (isRival(name) ? `${name} nos favoritos? O Beira-Rio inteiro viu.` : `${name} marcado a fogo nos favoritos.`),
  joined: (name, place) => `${name} entrou no time (${place}). ${isRival(name) ? 'Um gremista no vestiário.' : 'A camisa é vermelha.'}`,
  full: (size) => `O time já tem ${size} Pokémon. Não sobrou vaga nem no banco.`,
  saved: 'Build salva na rocha. Essa não derrete.',
};
