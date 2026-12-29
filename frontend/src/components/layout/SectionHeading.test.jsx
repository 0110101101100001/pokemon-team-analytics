import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import SectionHeading from './SectionHeading';
import { ClearHistoryLink } from '../CollectionTabs';

// O hook lê o hash do navegador; aqui não há janela.
vi.mock('../../hooks/useHashPath', () => ({ useHashPath: () => '' }));

// Sem layout no ambiente de teste (nem jsdom): o teste confere as classes que decidem a posição. O layout em si foi
// conferido em screenshots a 320, 360 e 390px.
const classesOf = (html, marker) => {
  const match = html.match(new RegExp(`<[a-z0-9]+[^>]*${marker}[^>]*class="([^"]*)"|<[a-z0-9]+[^>]*class="([^"]*)"[^>]*${marker}`));
  return (match?.[1] ?? match?.[2] ?? '').split(/\s+/);
};

describe('SectionHeading com asideBesideTitle', () => {
  const html = renderToStaticMarkup(
    <SectionHeading
      asideBesideTitle
      title="Pokédex Nacional"
      subtitle={<span>1158 Pokémon</span>}
      aside={<div>abas</div>}
    />,
  );
  const root = html.match(/^<div class="([^"]*)"/)[1].split(/\s+/);
  const aside = classesOf(html, 'data-heading-aside');
  const subtitle = html.match(/<p class="([^"]*)"/)[1].split(/\s+/);

  it('no celular, título e abas dividem uma linha que quebra, em vez de uma grade', () => {
    expect(root).toContain('max-sm:flex-wrap');
    expect(root.some((name) => name.startsWith('max-sm:grid'))).toBe(false);
  });

  it('o bloco das abas vai para a direita e desce inteiro, sem nada que o ponha sobre o título', () => {
    expect(aside).toEqual(expect.arrayContaining(['max-sm:ml-auto', 'max-sm:shrink-0']));
    const overlapping = /(^|:)(absolute|fixed|-?translate-|-m[lrx]?-|col-start|row-start|justify-self|z-)/;
    expect(aside.filter((name) => overlapping.test(name))).toEqual([]);
  });

  it('o subtítulo fica sempre na própria linha, depois do título e das abas', () => {
    expect(subtitle).toEqual(expect.arrayContaining(['max-sm:basis-full', 'max-sm:order-last']));
  });

  it('sem asideBesideTitle, nada muda no celular', () => {
    const plain = renderToStaticMarkup(<SectionHeading title="Golpes" subtitle="834 golpes" aside={<div>x</div>} />);
    expect(plain).not.toContain('max-sm:');
  });
});

describe('SectionHeading: encaixe das decorações dos temas', () => {
  const slot = (props) => renderToStaticMarkup(<SectionHeading title="Golpes" {...props} />).match(/<span[^>]*data-fx-slot="heading"[^>]*>/)?.[0];

  it('fica à esquerda do bloco da direita ou, sem ele, no fim da linha, sem ocupar lugar', () => {
    const beside = slot({ subtitle: '834 golpes', aside: <div>x</div> });
    expect(beside).toMatch(/right-full/);
    expect(beside).not.toContain('data-end');
    const end = slot({ subtitle: '834 golpes' });
    expect(end).toMatch(/data-end="true"/);
    [beside, end].forEach((html) => expect(html).toMatch(/aria-hidden="true".*pointer-events-none absolute bottom-0 h-0 w-0/));
  });

  it('sem subtítulo a linha é baixa demais, e não há encaixe', () => {
    expect(slot({ aside: <div>x</div> })).toBeUndefined();
    expect(slot({})).toBeUndefined();
  });
});

describe('ClearHistoryLink', () => {
  it('aparece só na aba Histórico com algo nela', () => {
    expect(renderToStaticMarkup(<ClearHistoryLink view="history" count={3} onClearHistory={() => {}} />)).toContain('Limpar histórico');
    expect(renderToStaticMarkup(<ClearHistoryLink view="history" count={0} onClearHistory={() => {}} />)).toBe('');
    expect(renderToStaticMarkup(<ClearHistoryLink view="all" count={3} onClearHistory={() => {}} />)).toBe('');
  });
});
