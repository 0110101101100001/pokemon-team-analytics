// Conferência dos temas especiais em um Chrome headless de verdade, pelo DevTools Protocol (WebSocket nativo do Node,
// sem dependências): troca por todos os temas (atributo data-theme do <html>, como faz o controlador), conta os nós
// .fx-* de cada um, confere que nada sobra ao voltar a um tema comum, mede CLS e long tasks e tira screenshots.
//
// Uso (com o `npm run dev` no ar):
//   node scripts/theme-fx-check.mjs [pasta-dos-screenshots]
// Variáveis: CHROME_PATH (padrão: o Chrome do Windows), APP_URL (padrão: http://localhost:5173/).
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { THEMES } from '../src/theme/themes.js';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP_URL = process.env.APP_URL ?? 'http://localhost:5173/';
const OUT = process.argv[2] ?? join(tmpdir(), 'theme-fx-shots');
const PORT = 9333;
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'theme-fx-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

async function targetSocket() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // O Chrome ainda está subindo.
    }
    await sleep(200);
  }
  throw new Error('Chrome não respondeu');
}

const socket = new WebSocket(await targetSocket());
await new Promise((resolve) => { socket.onopen = resolve; });
let nextId = 0;
const pending = new Map();
const consoleErrors = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  } else if (message.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)));
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
};
// Decorações do header (bits e pontas/curvas das trilhas) que chegam a menos de 6px de um controle ou texto do header.
const TOUCHES = `(() => {
  const header = document.querySelector('header.app-header');
  const skip = '[aria-hidden="true"], [data-fx-slot], [role="dialog"]';
  const content = [...header.querySelectorAll('*')].filter((el) => !el.closest(skip)
    && (el.childElementCount === 0 || /^(A|BUTTON|INPUT|SELECT|IMG|LABEL)$/.test(el.tagName) || el.getAttribute('role')))
    .map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.width > 0 && box.height > 0);
  const decor = [...header.querySelectorAll('[data-fx-slot] :is(.fx-eye, .fx-root-hang, .fx-flag, .fx-egg, .fx-bulb, .fx-flower, .fx-tail:not([data-hidden]), .fx-petrova-sun, .fx-petrova-planet, .fx-canal-sun)')]
    .map((el) => el.getBoundingClientRect()).filter((box) => box.width > 0 || box.height > 0);
  const near = (a, b) => a.left - 6 < b.right && b.left - 6 < a.right && a.top - 6 < b.bottom && b.top - 6 < a.bottom;
  const hits = [];
  for (const d of decor) for (const { el, box } of content) if (near(d, box)) hits.push((el.textContent || el.tagName).trim().slice(0, 24));
  return { decor: decor.length, hits: [...new Set(hits)] };
})()`;
const click = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
};
const viewport = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
};

const report = { themes: {}, leftovers: null, reducedMotion: null, cls: null, scroll: null, consoleErrors };

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await viewport(1280, 900);
  await send('Page.navigate', { url: APP_URL });
  await sleep(6000); // carrega a Pokédex e a sessão (visitante: o controlador fica no smeargle)

  // CLS e long tasks desde aqui (layout-shift sem input recente; long task = mais de 50 ms na thread principal).
  await evaluate(`(() => {
    window.__cls = 0; window.__long = [];
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
      .observe({ type: 'layout-shift', buffered: false });
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__long.push(Math.round(e.duration)); })
      .observe({ type: 'longtask', buffered: false });
    window.__setTheme = (id) => { document.documentElement.dataset.theme = id; };
    window.__fxCount = () => document.querySelectorAll('.fx-root, [class*="fx-"]').length;
  })()`);

  for (const theme of THEMES) {
    await evaluate(`window.__setTheme(${JSON.stringify(theme.id)})`);
    await sleep(400);
    report.themes[theme.id] = await evaluate(`({
      fx: [...new Set([...document.querySelectorAll('.fx-root')].map((n) => n.dataset.fx))],
      nodes: window.__fxCount(),
      edgeHidden: document.documentElement.dataset.fxEdge ?? null,
      heading: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily.split(',')[0],
      cardRadius: getComputedStyle(document.querySelector('.print-card') ?? document.body).borderTopLeftRadius,
      headerHeight: Math.round(document.querySelector('.app-header').getBoundingClientRect().height),
    })`);
  }

  // Voltar a um tema comum não pode deixar nós .fx-* nem a marca da borda.
  await evaluate(`window.__setTheme('smeargle')`);
  await sleep(300);
  report.leftovers = await evaluate(`({ nodes: window.__fxCount(), edge: document.documentElement.dataset.fxEdge ?? null })`);

  // CLS das trocas de tema (sem rolar).
  await evaluate('window.__cls = 0');
  // O módulo vem do dev server do Vite: é a mesma instância que o app usa.
  for (const theme of THEMES) {
    // A troca real vem de um clique no cartão do tema: o clique (em uma margem vazia) vem antes, como no seletor. O
    // que se desloca logo depois de um input não conta no CLS; o que vier depois (fonte atrasada etc.) conta.
    await click(6, 600);
    await evaluate(`window.__setTheme(${JSON.stringify(theme.id)})`);
    await sleep(600);
  }
  report.cls = { troca: await evaluate('Math.round(window.__cls * 10000) / 10000') };

  // Rolagem com o smeargle (base) e com o natal já estável: long tasks e CLS de cada uma. A troca de tema em si
  // (recalcular o estilo da página inteira) fica de fora: espera 3 s antes de medir.
  const scrollPhase = async (id) => {
    await evaluate(`window.scrollTo(0, 0); window.__setTheme(${JSON.stringify(id)})`);
    await sleep(3000);
    await evaluate('window.__long = []; window.__cls = 0');
    for (let step = 0; step < 6; step += 1) {
      await evaluate('window.scrollBy(0, 400)');
      await sleep(1000);
    }
    await evaluate('window.scrollTo(0, 0)');
    await sleep(800);
    return { longTasks: await evaluate('window.__long'), cls: await evaluate('Math.round(window.__cls * 10000) / 10000') };
  };
  report.scroll = {
    smeargle: await scrollPhase('smeargle'),
    delibird: await scrollPhase('delibird'),
    alcremie: await scrollPhase('alcremie'),
    'trevenant-shiny': await scrollPhase('trevenant-shiny'),
    // O filtro gb4 nos sprites não pode travar a rolagem da Pokédex.
    pikachu: await scrollPhase('pikachu'),
    serperior: await scrollPhase('serperior'),
    zoroark: await scrollPhase('zoroark'),
    heracross: await scrollPhase('heracross'),
    maushold: await scrollPhase('maushold'),
    wailord: await scrollPhase('wailord'),
    nickit: await scrollPhase('nickit'),
    'mr-rime': await scrollPhase('mr-rime'),
    chandelure: await scrollPhase('chandelure'),
    eevee: await scrollPhase('eevee'),
  };

  // Movimento reduzido: nada anima; neve, confete, folhas, vento, cauda e gaivotas nem existem.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(300);
  report.reducedMotion = {};
  for (const id of THEMES.filter((theme) => theme.fx).map((theme) => theme.id)) {
    await evaluate(`window.__setTheme(${JSON.stringify(id)})`);
    await sleep(300);
    report.reducedMotion[id] = await evaluate(`({
      animated: [...document.querySelectorAll('.fx-root *')].filter((n) => getComputedStyle(n).animationName !== 'none').length,
      moving: document.querySelectorAll('.fx-flake, .fx-confetti, .fx-leaf, .fx-tail, .fx-gull, .fx-petal, .fx-mote, .fx-dust, .fx-heart, .fx-mouse-run, .fx-petrova-drift').length,
    })`);
  }
  await send('Emulation.setEmulatedMedia', { features: [] });

  // Screenshots: smeargle e os seis especiais, 1280 e 412, header grande (topo) e compacto (rolado), e um modal.
  // FX_THEMES=delibird,smeargle limita os temas das fotos.
  const shotThemes = process.env.FX_THEMES?.split(',') ?? ['smeargle', 'delibird', 'scorbunny', 'wailord'];
  report.touches = {};
  for (const id of shotThemes) {
    for (const [width, label] of [[1920, 'largo'], [1280, 'desktop'], [412, 'mobile']]) {
      await viewport(width, 900, width < 640);
      await evaluate(`window.scrollTo(0, 0); window.__setTheme(${JSON.stringify(id)})`);
      await sleep(1200);
      await shot(`${id}-${label}-grande`);
      report.touches[`${id}-${label}-grande`] = await evaluate(TOUCHES);
      await evaluate('window.scrollTo(0, 700)');
      await sleep(900);
      await shot(`${id}-${label}-compacto`);
      report.touches[`${id}-${label}-compacto`] = await evaluate(TOUCHES);
      await evaluate('window.scrollTo(0, 0)');
      await sleep(400);
      // Modal: o "Sobre" (está no header no desktop; no celular, no "Mais").
      const opened = await evaluate(`(() => {
        const button = [...document.querySelectorAll('button')].find((b) => /^\\s*Sobre\\s*$/.test(b.textContent));
        if (!button) return false; button.click(); return true;
      })()`);
      if (opened) {
        await sleep(900);
        await shot(`${id}-${label}-modal`);
        await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
        await sleep(400);
      }
    }
  }
} finally {
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log(`Screenshots em ${OUT}`);
  socket.close();
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* o Chrome pode segurar o perfil um instante */ }
}
