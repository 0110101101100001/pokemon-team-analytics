import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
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

// Preload do que toda visita usa e o navegador só descobriria tarde: a fonte do texto corrido (Newsreader, recorte
// latin), citada no CSS, e o índice da Pokédex, pedido pelo App depois que o JS principal baixa e roda. Os nomes têm
// hash, então as tags entram no index.html só no build.
const PRELOADS = [
  { file: /newsreader-latin-wght-normal-[\w-]+\.woff2$/, attrs: { rel: 'preload', as: 'font', type: 'font/woff2' } },
  { file: /pokedex-index-[\w-]+\.js$/, attrs: { rel: 'modulepreload' } },
];
const preloadCritical = () => ({
  name: 'preload-critical',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => PRELOADS.map(({ file, attrs }) => {
      const name = Object.keys(bundle ?? {}).find((candidate) => file.test(candidate));
      // Um arquivo renomeado tiraria o preload sem aviso.
      if (!name) throw new Error(`preload-critical: nenhum arquivo do build casa com ${file}`);
      return { tag: 'link', attrs: { ...attrs, href: `/${name}`, crossorigin: '' }, injectTo: 'head' };
    }),
  },
});

const DAY = 24 * 60 * 60;

/*
  App instalável (PWA). O service worker guarda de saída só o esqueleto do site (JS, CSS, HTML, fontes e ícones), para
  ele abrir sem internet; o resto entra no cache conforme é visitado:
  - /data: as URLs levam ?v=<hash do conteúdo>, então o que está guardado nunca fica velho (CacheFirst); um deploy com
    dados novos troca as URLs, e as antigas saem pelo limite de entradas.
  - /sprites e as logos dos temas: nome fixo, então mostra o guardado e confere no fundo (StaleWhileRevalidate).
  - PokéAPI: dados que quase não mudam, mesma estratégia, com prazo.
  Supabase e o backend nunca passam pelo cache: login, contas e recomendações são sempre na rede.
  Imagens de outros sites (jsDelivr, wsrv.nl, Showdown) ficam fora: o <img> as busca sem CORS, e o Chrome cobra cerca
  de 7 MB da cota por resposta opaca guardada.
  Versão nova: o service worker novo espera, e o site avisa com um botão para atualizar (src/hooks/useAppUpdate.js).
*/
const pwa = VitePWA({
  registerType: 'prompt',
  injectRegister: null,
  includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
  manifest: {
    id: '/',
    name: 'Smearglepedia',
    short_name: 'Smearglepedia',
    description: 'Pokédex com estatísticas de uso da Smogon, montagem de times, calculadora de dano e o meta do Pokémon Champions.',
    lang: 'pt-BR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#efe6d6',
    theme_color: '#7a5f4e',
    icons: [
      { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,woff2,svg}', 'pwa-*.png', 'apple-touch-icon.png'],
    globIgnores: ['data/**', 'sprites/**'],
    navigateFallback: '/index.html',
    // Endereço de arquivo (/favoritos-dev.webp em outra aba) vai à rede; sem isso o service worker abriria o site.
    navigateFallbackDenylist: [/\/[^/?]+\.[a-z\d]+(?:\?|$)/i],
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/data/'),
        handler: 'CacheFirst',
        options: { cacheName: 'dados', expiration: { maxEntries: 600, purgeOnQuotaError: true }, cacheableResponse: { statuses: [200] } },
      },
      {
        urlPattern: ({ sameOrigin, url }) => sameOrigin && (url.pathname.startsWith('/sprites/') || url.pathname.startsWith('/logo-')),
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'imagens',
          expiration: { maxEntries: 3000, maxAgeSeconds: 60 * DAY, purgeOnQuotaError: true },
          cacheableResponse: { statuses: [200] },
        },
      },
      {
        urlPattern: ({ url }) => url.origin === 'https://pokeapi.co',
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'pokeapi',
          expiration: { maxEntries: 800, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
          cacheableResponse: { statuses: [200] },
        },
      },
    ],
  },
});

export default defineConfig({
  plugins: [react(), preloadCritical(), pwa],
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
    setupFiles: ['./src/test/setupCalcEngine.js', './src/test/setupQueryClient.js'],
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
