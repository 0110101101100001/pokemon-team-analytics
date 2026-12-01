/*
  Auditoria de contraste dentro da página (WCAG 2.1). Roda de duas formas:
  - colado no console do navegador: define window.contrastAudit; chame `contrastAudit()` para a página e o tema atuais;
  - injetado pelo run.mjs (Playwright), que troca os temas e as telas e amostra os pixels dos fundos com textura.
  Devolve { rows, sample }: `rows` são linhas da tabela (elemento | seletor | cor | fundo | razão | exigido | status);
  `sample` são os textos sobre textura/gradiente/imagem, que o executor mede pelo pior pixel atrás do texto.
*/
(() => {
  const parse = (value) => {
    const match = value && value.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const [r, g, b, a = 1] = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [r, g, b, a];
    }
    const srgb = value && value.match(/color\(srgb ([^)]+)\)/);
    if (srgb) {
      const [r, g, b, a = 1] = srgb[1].replace('/', ' ').split(/\s+/).filter(Boolean).map(Number);
      return [r * 255, g * 255, b * 255, a];
    }
    return [0, 0, 0, 0];
  };
  const over = (top, bottom) => {
    const a = top[3] + bottom[3] * (1 - top[3]);
    if (a === 0) return [0, 0, 0, 0];
    return [0, 1, 2].map((i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat(a);
  };
  const luminance = ([r, g, b]) => {
    const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}${c[3] < 1 ? `/${c[3].toFixed(2)}` : ''}`;

  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    // Conteúdo de um <details> fechado tem caixa, mas não aparece (só o <summary> aparece).
    const closed = el.closest('details:not([open])');
    if (closed && !el.closest('summary')) return false;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return false;
      if (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)') return false;
    }
    return true;
  };

  // Fundo efetivo: compõe as cores de fundo dos ancestrais até a primeira opaca. Textura, gradiente ou imagem em algum
  // deles (ou dentro do header, cujo papel é uma camada irmã) marcam o texto para a amostragem de pixels.
  const backgroundOf = (el) => {
    const layers = [];
    let textured = Boolean(el.closest('header'));
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') textured = true;
      const color = parse(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] >= 1) break;
    }
    const page = parse(getComputedStyle(document.body).backgroundColor);
    const base = page[3] ? page : [255, 255, 255, 1];
    return { color: layers.reverse().reduce((acc, layer) => over(layer, acc), base), textured };
  };

  // Retângulos das letras (só os nós de texto do próprio elemento): a amostragem fica nas letras, sem bordas e ícones.
  const textRects = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => {
    const range = document.createRange();
    range.selectNodeContents(n);
    return [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
  });

  // O elemento está à vista no centro das letras? Só um elemento com fundo (modal, escurecimento, painel) por cima o
  // esconde; camadas transparentes, como o botão esticado sobre o card, não contam.
  // O centro está dentro da área visível de todos os ancestrais que recortam (rolagem, painéis recolhidos)?
  const unclipped = (el, x, y) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const box = node.getBoundingClientRect();
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) return false;
    }
    return true;
  };

  const onTop = (el, rects) => rects.some((r) => {
    if (!unclipped(el, r.x + r.width / 2, r.y + r.height / 2)) return false;
    for (const hit of document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2)) {
      if (hit === el || el.contains(hit) || hit.contains(el)) return true;
      if (parse(getComputedStyle(hit).backgroundColor)[3] > 0.3) return false;
    }
    return false;
  });

  const describe = (el) => {
    const classes = [...el.classList].filter((c) => !c.includes(':') && !c.includes('[')).slice(0, 2).join('.');
    const type = el.dataset.type ? `[data-type=${el.dataset.type}]` : '';
    return `${el.tagName.toLowerCase()}${classes ? `.${classes}` : ''}${type}`;
  };
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);

  // Indicadores e controles (≥3:1 com o fundo ao redor): [seletor, propriedade da cor, nome].
  const UI = [
    ['header input, header select, .header-tools input, .header-tools select', 'borderBottomColor', 'borda do campo'],
    ['nav[aria-label="Gerações"] li button > span:last-child', 'backgroundColor', 'segmento da barra de gerações'],
    ['[aria-label="Coleções"] [role=tab]', 'borderTopColor', 'borda do chip de coleção'],
    ['button[aria-controls="advanced-filters"]', 'borderTopColor', 'borda de Avançados'],
    ['[aria-label="Visualização"]', 'borderTopColor', 'borda de Grade/Lista'],
    ['[aria-label="Tem estatísticas de uso na Smogon"]', 'backgroundColor', 'ponto da Smogon'],
    ['.type-chip', 'backgroundColor', 'fundo do chip de tipo'],
    ['kbd', 'borderTopColor', 'borda do atalho "/"'],
  ];

  function contrastAudit({ limit = 900 } = {}) {
    const rows = [];
    const sample = [];
    const seen = new Set();
    const push = (row) => {
      const key = `${row.kind}|${row.selector}|${row.color}|${row.background}`;
      if (seen.has(key)) return;
      seen.add(key);
      rows.push(row);
    };

    const textElements = [...document.querySelectorAll('body *')].filter((el) =>
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && visible(el)).slice(0, limit);
    for (const el of textElements) {
      const rects = textRects(el).filter((r) => r.y < innerHeight && r.y + r.height > 0 && r.x < innerWidth);
      if (!rects.length || !onTop(el, rects)) continue;
      const style = getComputedStyle(el);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const required = large ? 3 : 4.5;
      const { color: bg, textured } = backgroundOf(el);
      let fg = parse(style.color);
      // Texto transparente não é lido (o texto visível vem de outra camada).
      if (fg[3] === 0) continue;
      for (let node = el; node; node = node.parentElement) fg = [...fg.slice(0, 3), fg[3] * Number(getComputedStyle(node).opacity)];
      const fgOnBg = over(fg, bg);
      const value = ratio(fgOnBg, bg);
      const row = {
        kind: 'texto', element: label(el), selector: describe(el), color: hex(fg), background: hex(bg),
        ratio: Number(value.toFixed(2)), required, status: value >= required ? 'ok' : 'FALHA', textured,
        disabled: el.closest('[disabled], [aria-disabled="true"]') ? 'desabilitado' : '',
      };
      if (textured) {
        el.dataset.auditId = String(sample.length);
        sample.push({ id: sample.length, rects, fg: fgOnBg.slice(0, 3), row });
      }
      push(row);
    }

    for (const [selector, property, name] of UI) {
      for (const el of document.querySelectorAll(selector)) {
        if (!visible(el)) continue;
        const box = el.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight || !onTop(el, [{ x: box.x, y: box.y, width: box.width, height: box.height }])) continue;
        const color = parse(getComputedStyle(el)[property]);
        if (color[3] === 0) continue;
        const { color: bg } = backgroundOf(el.parentElement ?? el);
        let value = ratio(over(color, bg), bg);
        // Chip de tipo: vale o fundo ou o fio de 1px (box-shadow inset), o que contrastar mais com a superfície.
        if (el.classList.contains('type-chip')) {
          const edge = parse(getComputedStyle(el).boxShadow);
          if (edge[3] > 0) value = Math.max(value, ratio(over(edge, bg), bg));
        }
        push({
          kind: 'interface', element: name, selector: describe(el), color: hex(color), background: hex(bg),
          ratio: Number(value.toFixed(2)), required: 3, status: value >= 3 ? 'ok' : 'FALHA', textured: false,
          disabled: el.closest('[disabled], [aria-disabled="true"]') ? 'desabilitado' : '',
        });
      }
    }

    // Anel de foco: 2px no --accent (ou --focus, se o tema definir) contra o fundo dos controles focáveis.
    const probe = document.createElement('span');
    probe.style.color = 'var(--focus, var(--accent))';
    document.body.append(probe);
    const focusColor = parse(getComputedStyle(probe).color);
    probe.remove();
    for (const el of [...document.querySelectorAll('main button, main a[href], header button, header a[href], .header-tools input, [role=dialog] button')].filter(visible).filter((el) => {
      const box = el.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight && onTop(el, [{ x: box.x, y: box.y, width: box.width, height: box.height }]);
    }).slice(0, 80)) {
      const { color: bg } = backgroundOf(el.parentElement ?? el);
      const value = ratio(focusColor, bg);
      push({
        kind: 'foco', element: 'anel de foco', selector: describe(el), color: hex(focusColor), background: hex(bg),
        ratio: Number(value.toFixed(2)), required: 3, status: value >= 3 ? 'ok' : 'FALHA', textured: false, disabled: '',
      });
    }
    return { rows, sample };
  }

  window.contrastAudit = contrastAudit;
})();
