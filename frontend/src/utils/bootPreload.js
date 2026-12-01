// O que a primeira tela precisa antes de a tela de carregamento sair. Nada aqui falha: uma imagem ou um pacote que
// não chega só deixa de ser esperado, e `withTimeout` põe um teto para a abertura nunca ficar presa.

/** Resolve quando `promise` termina ou quando `ms` passam, o que vier primeiro (nunca rejeita). */
export function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    Promise.resolve(promise).catch(() => {}),
    new Promise((resolve) => { timer = setTimeout(resolve, ms); }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Baixa e decodifica as imagens. `crossOrigin` tem de ser o mesmo da <img> que vai usar cada uma (o sprite recortado
 * do desktop lê os pixels, com CORS): com modos diferentes o navegador guarda duas cópias e baixa de novo.
 */
export function preloadImages(urls, { crossOrigin = null } = {}) {
  return Promise.all(urls.map((url) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.src = url;
    return image.decode().catch(() => {});
  }));
}
