import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERRUPT_EVENTS, listenForInterrupt, scrollToElement } from './GenerationNav';

// Sem jsdom: uma janela mínima com ouvintes de verdade, para o salto pela barra.
function fakeWindow({ reduceMotion = false } = {}) {
  const listeners = new Map();
  return {
    listeners,
    addEventListener: vi.fn((type, fn, options) => {
      const wrapped = options?.once ? (...args) => { listeners.get(type)?.delete(wrapped); fn(...args); } : fn;
      wrapped.original = fn;
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(wrapped);
    }),
    removeEventListener: vi.fn((type, fn) => {
      for (const entry of listeners.get(type) ?? []) if (entry.original === fn) listeners.get(type).delete(entry);
    }),
    dispatch(type) { [...(listeners.get(type) ?? [])].forEach((fn) => fn()); },
    count(type) { return listeners.get(type)?.size ?? 0; },
    matchMedia: () => ({ matches: reduceMotion }),
  };
}

describe('salto pela barra de gerações', () => {
  let win;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', (fn) => setTimeout(fn, 16));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('um gesto do usuário destrava uma vez e solta os outros ouvintes', () => {
    win = fakeWindow();
    vi.stubGlobal('window', win);
    const unlock = vi.fn();
    const stop = listenForInterrupt(unlock);
    INTERRUPT_EVENTS.forEach((type) => expect(win.count(type)).toBe(1));
    win.dispatch('wheel');
    stop();
    expect(unlock).toHaveBeenCalledTimes(1);
    INTERRUPT_EVENTS.forEach((type) => expect(win.count(type)).toBe(0));
  });

  it('onFinish só é chamado quando a rolagem suave termina', () => {
    win = fakeWindow();
    vi.stubGlobal('window', win);
    const element = { scrollIntoView: vi.fn(), querySelector: () => null };
    const onFinish = vi.fn();
    scrollToElement(element, onFinish);
    expect(element.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    vi.advanceTimersByTime(500);
    expect(onFinish).not.toHaveBeenCalled();
    win.dispatch('scrollend');
    expect(onFinish).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('sem scrollend (já no alvo), o teto chama onFinish', () => {
    win = fakeWindow();
    vi.stubGlobal('window', win);
    const onFinish = vi.fn();
    scrollToElement({ scrollIntoView: () => {}, querySelector: () => null }, onFinish);
    vi.advanceTimersByTime(1200);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(win.count('scrollend')).toBe(0);
  });

  it('com movimento reduzido, rola na hora e destrava no quadro seguinte', () => {
    win = fakeWindow({ reduceMotion: true });
    vi.stubGlobal('window', win);
    const element = { scrollIntoView: vi.fn(), querySelector: () => null };
    const onFinish = vi.fn();
    scrollToElement(element, onFinish);
    expect(element.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    vi.advanceTimersByTime(16);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
