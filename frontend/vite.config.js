import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

// Hash do conteúdo de public/data (caminhos e bytes): vira o ?v= das URLs de src/services/staticData.js.
function hashDirectory(dir) {
  const hash = createHash('sha256');
  const walk = (relative) => {
    for (const entry of readdirSync(path.join(dir, relative), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const child = path.posix.join(relative, entry.name);
      if (entry.isDirectory()) walk(child);
      else hash.update(child).update(readFileSync(path.join(dir, child)));
    }
  };
  walk('');
  return hash.digest('hex').slice(0, 10);
}

// Preload da fonte do texto corrido (Newsreader, recorte latin): o nome tem hash, então entra no index.html só no
// build. Sem isso o navegador só descobre o arquivo depois de baixar e ler o CSS.
const PRELOADED_FONT = /newsreader-latin-wght-normal-[\w-]+\.woff2$/;
const preloadFont = () => ({
  name: 'preload-font',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => {
      const file = Object.keys(bundle ?? {}).find((name) => PRELOADED_FONT.test(name));
      // Trocar o arquivo da fonte em fonts.css sem atualizar PRELOADED_FONT tirava o preload sem aviso.
      if (!file) throw new Error(`preload-font: nenhum arquivo do build casa com ${PRELOADED_FONT}`);
      return [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: '' }, injectTo: 'head' }];
    },
  },
});

export default defineConfig({
  plugins: [react(), preloadFont()],
  build: {
    // As texturas e pincéis do header (src/assets/header) viram arquivos, nunca data: URI dentro do CSS: os SVG de
    // ~4 KB entrariam no limite padrão e, usados em mask e -webkit-mask, apareceriam duas vezes no CSS inicial.
    // Como arquivos, ficam no cache imutável de /assets e o CSS não precisa ser baixado de novo quando só eles mudam.
    assetsInlineLimit: (file) => (file.replace(/\\/g, '/').includes('/src/assets/header/') ? false : undefined),
    // O motor de dano (@smogon/calc) já fica em um pacote à parte, baixado só pela calculadora; aqui ele só ganha um
    // nome reconhecível. manualChunks juntaria nele código compartilhado e o faria entrar no carregamento inicial.
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) => (chunk.moduleIds.some((id) => id.includes('/node_modules/@smogon/calc/'))
          ? 'assets/smogon-calc-[hash].js'
          : 'assets/[name]-[hash].js'),
      },
    },
  },
  define: {
    __DATA_VERSION__: JSON.stringify(hashDirectory(path.resolve(__dirname, 'public/data'))),
  },
  test: {
    setupFiles: ['./src/test/setupCalcEngine.js'],
    // Os testes do Esboço, do gauntlet e da comparação de candidatos fazem milhares de contas na @smogon/calc: levam
    // de 1 a 2 s sozinhos, mas passam dos 5 s padrão com a máquina ocupada.
    testTimeout: 30000,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      'lucide.react': path.resolve(__dirname, 'node_modules/lucide-react/dist/esm/lucide-react.js'),
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
