/*
  Majora's Mask no tema do Darkrai shiny: os textos (quem os usa é ./themeCopy). As falas da ficha ficam em ./sheetQuotes,
  que só a ficha carrega.
  Quem fala é o vendedor de máscaras: gentil demais, sempre com um olho no relógio. Sem spoiler: só a premissa do jogo (a lua
  cai em três dias e dá para voltar ao primeiro).
*/
export const MAJORA_THEME = 'darkrai';

export const MAJORA_COPY = {
  speaker: 'Vendedor de máscaras',
  lines: [
    'Olhei a mochila inteira. Esse não está nela.',
    'Procurei nos três dias. Em nenhum.',
    'Volte ao primeiro dia e digite outro nome.',
    'Com esse nome, nem a torre do relógio responde.',
    'Ainda faltam algumas horas. Tente mais uma vez.',
    'Que rosto sério. Quer uma máscara enquanto procura?',
  ],
  notFound: { title: 'O terceiro dia acabou', description: 'Esta página não chegou ao amanhecer.', action: 'Voltar ao primeiro dia' },
  networkError: 'O relógio parou sem conexão',
  favorite: (name) => `Uma máscara para ${name}, já guardada nos favoritos.`,
  joined: (name, place) => `Antes que a lua caia: ${name} entrou no time (${place}).`,
  full: (size) => `O time já tem ${size} Pokémon. Na torre não cabe mais ninguém.`,
  saved: 'Build salva. Essa fica, mesmo se o tempo voltar.',
};
