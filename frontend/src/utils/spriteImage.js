import { opaqueBounds } from './heightScale';

// A partir daqui um pixel conta como o branco do fundo (os sprites antigos usam branco puro, às vezes quase).
const WHITE_MIN = 245;

/**
 * Apaga o fundo branco de um sprite (Geração 1 e 2 sem versão transparente): torna transparentes os pixels brancos
 * ligados à borda, por preenchimento a partir dela. O branco dentro do Pokémon (olhos, barriga) fica. Muda `data`.
 */
export function removeEdgeWhite(data, width, height) {
  const isWhite = (index) => data[index * 4 + 3] > 0
    && data[index * 4] >= WHITE_MIN && data[index * 4 + 1] >= WHITE_MIN && data[index * 4 + 2] >= WHITE_MIN;
  const seen = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    const index = y * width + x;
    if (!seen[index] && isWhite(index)) {
      seen[index] = 1;
      stack.push(index);
    }
  };
  for (let x = 0; x < width; x += 1) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y += 1) { push(0, y); push(width - 1, y); }
  while (stack.length) {
    const index = stack.pop();
    data[index * 4 + 3] = 0;
    const x = index % width;
    const y = (index - x) / width;
    if (x > 0) push(x - 1, y);
    if (x < width - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < height - 1) push(x, y + 1);
  }
  return data;
}

// Resultado de cada URL (e modo), compartilhado entre aberturas do modal e entre normal e shiny.
const cache = new Map();

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Sprite indisponível: ${url}`));
    image.src = url;
  });
}

/**
 * Sprite pronto para o modal: recortado na caixa dos pixels opacos (e sem o fundo branco, com `removeWhite`), como
 * data URL com a largura e a altura do recorte. Se o canvas não puder ler os pixels (CORS), devolve a própria URL
 * sem medidas e avisa no console. Rejeita se a imagem não carregar, para quem chamou tentar a próxima URL.
 */
export function processSprite(url, { removeWhite = false } = {}) {
  const key = `${removeWhite ? 'w' : '-'}|${url}`;
  if (!cache.has(key)) {
    const pending = loadImage(url).then((image) => {
      const { naturalWidth: width, naturalHeight: height } = image;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, width, height);
        if (removeWhite) {
          removeEdgeWhite(pixels.data, width, height);
          context.putImageData(pixels, 0, 0);
        }
        const box = opaqueBounds(pixels.data, width, height) ?? { x: 0, y: 0, w: width, h: height };
        const crop = document.createElement('canvas');
        crop.width = box.w;
        crop.height = box.h;
        crop.getContext('2d').drawImage(canvas, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
        return { src: crop.toDataURL(), width: box.w, height: box.h };
      } catch (error) {
        console.warn('Sprite sem leitura de pixels; aparece sem recorte:', error);
        return { src: url, width: null, height: null };
      }
    });
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return cache.get(key);
}
