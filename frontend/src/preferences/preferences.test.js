import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PREFERENCES, DEX_MAX, createPreferencesStore, isValidPreference, normalizeDisplayName, toggleRegistered, withDefaults } from './preferences';

function fakeRoot() {
  const classes = new Set();
  return { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) }, style: { fontSize: '' }, classes };
}

function setup({ rows = {}, saveError = null } = {}) {
  const root = fakeRoot();
  const api = {
    fetch: vi.fn(async (userId) => rows[userId] ?? null),
    save: vi.fn(async (userId, patch) => {
      if (saveError) throw saveError;
      rows[userId] = { ...rows[userId], ...patch };
    }),
  };
  const onSaveError = vi.fn();
  return { store: createPreferencesStore({ api, root, onSaveError }), api, root, rows, onSaveError };
}

describe('preferências da conta', () => {
  it('visitante fica nos padrões, sem consultar o banco', async () => {
    const { store, api } = setup();
    await store.restore(null);
    expect(store.getState()).toEqual({ userId: null, status: 'signed-out', values: DEFAULT_PREFERENCES });
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it('carrega a linha da conta; colunas nulas viram o padrão', async () => {
    const { store } = setup({ rows: { u1: { default_level: 50, display_name: null, font_scale: 'large' } } });
    await store.restore('u1');
    expect(store.getState().status).toBe('ready');
    expect(store.getState().values).toMatchObject({ default_level: 50, display_name: null, font_scale: 'large', default_format: 'ou' });
  });

  it('aplica animações reduzidas e o tamanho da fonte no <html>', async () => {
    const { store, root } = setup({ rows: { u1: { reduce_motion: true, font_scale: 'larger' } } });
    await store.restore('u1');
    expect(root.classes.has('reduce-motion')).toBe(true);
    expect(root.style.fontSize).toBe('125%');
    await store.save({ reduce_motion: false, font_scale: 'normal' });
    expect(root.classes.has('reduce-motion')).toBe(false);
    expect(root.style.fontSize).toBe('');
  });

  it('salvar vale na hora e grava só as colunas mudadas', async () => {
    const { store, api } = setup();
    await store.restore('u1');
    const saving = store.save({ home_section: 'calculadora' });
    expect(store.getState().values.home_section).toBe('calculadora');
    expect(await saving).toBe(true);
    expect(api.save).toHaveBeenCalledWith('u1', { home_section: 'calculadora' });
  });

  it('se a gravação falha, volta ao último valor confirmado e avisa', async () => {
    const { store, onSaveError } = setup({ rows: { u1: { default_level: 50 } }, saveError: new Error('rede') });
    await store.restore('u1');
    expect(await store.save({ default_level: 100 })).toBe(false);
    expect(store.getState().values.default_level).toBe(50);
    expect(onSaveError).toHaveBeenCalled();
  });

  it('visitante não grava nada', async () => {
    const { store, api } = setup();
    await store.restore(null);
    expect(await store.save({ default_level: 50 })).toBe(false);
    expect(api.save).not.toHaveBeenCalled();
  });

  it('a resposta atrasada de uma conta anterior é ignorada', async () => {
    let release;
    const { store, api } = setup();
    api.fetch.mockImplementationOnce(() => new Promise((resolve) => {
      release = () => resolve({ default_level: 50 });
    }));
    const first = store.restore('u1');
    await store.restore(null);
    release();
    await first;
    expect(store.getState()).toMatchObject({ userId: null, status: 'signed-out' });
  });
});

describe('normalizeDisplayName', () => {
  it('apara, junta espaços, corta em 40 e transforma vazio em null', () => {
    expect(normalizeDisplayName('  Mestre   Kaique ')).toBe('Mestre Kaique');
    expect(normalizeDisplayName('   ')).toBeNull();
    expect(normalizeDisplayName('x'.repeat(50))).toHaveLength(40);
  });
});

describe('modo Pokédex', () => {
  it('registra no fim e tira sem mexer na ordem dos outros', () => {
    expect(toggleRegistered(['pikachu'], 'eevee', true)).toEqual(['pikachu', 'eevee']);
    expect(toggleRegistered(['pikachu', 'eevee', 'mew'], 'eevee', false)).toEqual(['pikachu', 'mew']);
  });

  it('não muda nada quando já está no estado pedido, sem nome ou com a dex cheia', () => {
    expect(toggleRegistered(['pikachu'], 'pikachu', true)).toBeNull();
    expect(toggleRegistered(['pikachu'], 'eevee', false)).toBeNull();
    expect(toggleRegistered([], '', true)).toBeNull();
    const full = Array.from({ length: DEX_MAX }, (_, index) => `p${index}`);
    expect(toggleRegistered(full, 'mew', true)).toBeNull();
  });
});

describe('validação das preferências', () => {
  it('valor do banco fora do permitido vale o padrão', () => {
    const values = withDefaults({ gender: 'outro', height_cm: 900, grid_sprite_style: 'javascript:alert(1)', sprite_style: 'home', shiny_sprites: 'sim' });
    expect(values.gender).toBe('male');
    expect(values.height_cm).toBeNull();
    expect(values.grid_sprite_style).toBe('2d');
    expect(values.sprite_style).toBe('home');
    expect(values.shiny_sprites).toBe(false);
  });

  it('null só onde o padrão é null; chave desconhecida nunca', () => {
    expect(isValidPreference('height_cm', null)).toBe(true);
    expect(isValidPreference('height_cm', 170)).toBe(true);
    expect(isValidPreference('height_cm', 170.5)).toBe(false);
    expect(isValidPreference('gender', null)).toBe(false);
    expect(isValidPreference('user_id', 'outra-conta')).toBe(false);
    expect(isValidPreference('dex_registered', Array(DEX_MAX + 1).fill('pikachu'))).toBe(false);
  });

  it('save grava só as chaves válidas', async () => {
    const api = { fetch: vi.fn().mockResolvedValue(null), save: vi.fn().mockResolvedValue() };
    const store = createPreferencesStore({ api });
    await store.restore('u1');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await store.save({ user_id: 'u2', gender: 'female' })).toBe(true);
    expect(api.save).toHaveBeenCalledWith('u1', { gender: 'female' });
    expect(await store.save({ user_id: 'u2' })).toBe(false);
    expect(api.save).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
