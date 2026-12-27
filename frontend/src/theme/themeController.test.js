import { describe, expect, it, vi } from 'vitest';
import { PARTY_STORAGE_KEY, THEME_STORAGE_KEY, createThemeController, readStoredTheme } from './themeController';
import { defaultThemeFor, partyThemeFor } from './themes';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    data,
  };
}

function fakeRoot() {
  const classes = new Set();
  return { dataset: {}, classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) }, classes };
}

// Julho: fora de abril e dezembro, o padrão é o Smeargle.
const JULY = new Date(2026, 6, 15);

function setup({ stored, saved = {}, saveError = null, date = JULY } = {}) {
  const storage = fakeStorage(stored ? { [THEME_STORAGE_KEY]: stored } : {});
  const root = fakeRoot();
  const api = {
    fetch: vi.fn(async (userId) => saved[userId] ?? null),
    save: vi.fn(async (userId, theme) => {
      if (saveError) throw saveError;
      saved[userId] = theme;
    }),
  };
  const onSaveError = vi.fn();
  const controller = createThemeController({ storage, root, api, onSaveError, schedule: () => 0, now: () => date });
  return { storage, root, api, onSaveError, controller };
}

describe('padrão pela data (defaultThemeFor): o dia ganha do mês', () => {
  it.each([
    [new Date(2026, 9, 8), 'mimikyu'],
    [new Date(2026, 9, 9, 0, 0), 'heracross'],
    [new Date(2026, 9, 9, 23, 59), 'heracross'],
    [new Date(2026, 9, 10), 'mimikyu'],
    [new Date(2026, 9, 31), 'mimikyu'],
    [new Date(2027, 1, 13), 'smeargle'],
    [new Date(2027, 1, 14), 'maushold'],
    [new Date(2027, 1, 15), 'smeargle'],
    [new Date(2027, 1, 27), 'pikachu'],
    [new Date(2027, 1, 28), 'smeargle'],
    [new Date(2027, 2, 1), 'nickit'],
    [new Date(2027, 2, 19), 'nickit'],
    [new Date(2027, 2, 31, 23, 59), 'nickit'],
    [new Date(2027, 3, 1), 'zoroark'],
    [new Date(2027, 5, 11), 'alcremie'],
    [new Date(2027, 5, 12), 'maushold'],
    [new Date(2027, 5, 13), 'alcremie'],
    [new Date(2027, 3, 30, 23, 59), 'scorbunny'],
    [new Date(2027, 4, 1), 'eevee'],
    [new Date(2027, 4, 3, 23, 59), 'eevee'],
    [new Date(2027, 4, 4), 'serperior'],
    [new Date(2027, 4, 4, 23, 59), 'serperior'],
    [new Date(2027, 4, 5), 'eevee'],
    [new Date(2027, 4, 31, 23, 59), 'eevee'],
    [new Date(2027, 6, 31, 23, 59), 'smeargle'],
    [new Date(2027, 7, 1), 'chandelure'],
    [new Date(2027, 7, 31, 23, 59), 'chandelure'],
    [new Date(2027, 8, 1), 'smeargle'],
    [new Date(2027, 8, 30, 23, 59), 'smeargle'],
    [new Date(2027, 9, 1), 'mimikyu'],
    [new Date(2027, 9, 31, 23, 59), 'mimikyu'],
    [new Date(2027, 10, 1), 'mr-rime'],
    [new Date(2027, 10, 11), 'mr-rime'],
    [new Date(2027, 10, 30, 23, 59), 'mr-rime'],
    [new Date(2027, 11, 1), 'delibird'],
  ])('%s → %s', (date, theme) => {
    expect(defaultThemeFor(date)).toBe(theme);
  });

  it('14/2 e 12/6 são dias de festa do Maushold', () => {
    expect(partyThemeFor(new Date(2027, 1, 14))).toBe('maushold');
    expect(partyThemeFor(new Date(2027, 5, 12))).toBe('maushold');
    expect(partyThemeFor(new Date(2027, 5, 13))).toBeNull();
  });

  it('só 19/3 é dia de festa do Nickit: o resto de março tem o tema, sem convite', () => {
    expect(partyThemeFor(new Date(2027, 2, 19))).toBe('nickit');
    expect(partyThemeFor(new Date(2027, 2, 18))).toBeNull();
    expect(partyThemeFor(new Date(2027, 2, 20))).toBeNull();
  });

  it('só 24/5 é dia de festa da Eevee (o Dia Nacional do Café); o Chandelure não tem um', () => {
    expect(partyThemeFor(new Date(2027, 4, 24))).toBe('eevee');
    expect(partyThemeFor(new Date(2027, 4, 23))).toBeNull();
    expect(partyThemeFor(new Date(2027, 4, 25))).toBeNull();
    for (let day = 1; day <= 31; day += 1) expect(partyThemeFor(new Date(2027, 7, day))).toBeNull();
  });

  it('só 11/11 é dia de festa do Mr. Rime: o resto de novembro tem o tema, sem convite', () => {
    expect(partyThemeFor(new Date(2027, 10, 11))).toBe('mr-rime');
    expect(partyThemeFor(new Date(2027, 10, 10))).toBeNull();
    expect(partyThemeFor(new Date(2027, 10, 12))).toBeNull();
  });

  it('só 4/5 é dia de festa do Serperior (o Dia de Star Wars)', () => {
    expect(partyThemeFor(new Date(2027, 4, 4))).toBe('serperior');
    expect(partyThemeFor(new Date(2027, 4, 3))).toBeNull();
    expect(partyThemeFor(new Date(2027, 4, 5))).toBeNull();
  });

  it('só 31/10 é dia de festa do Mimikyu: o resto de outubro tem o tema, sem convite', () => {
    expect(partyThemeFor(new Date(2027, 9, 31))).toBe('mimikyu');
    expect(partyThemeFor(new Date(2027, 9, 30))).toBeNull();
    expect(partyThemeFor(new Date(2027, 10, 1))).toBeNull();
  });

  it('só 9/10 é dia de festa do Heracross', () => {
    expect(partyThemeFor(new Date(2026, 9, 9))).toBe('heracross');
    expect(partyThemeFor(new Date(2026, 9, 8))).toBeNull();
    expect(partyThemeFor(new Date(2026, 9, 10))).toBeNull();
  });
});

describe('dia de festa (9/10)', () => {
  const PARTY = new Date(2026, 9, 9, 15);
  const AFTER = new Date(2026, 9, 10, 9);

  it('visitante: vê o Heracross e não recebe convite; no dia seguinte, o padrão do mês', async () => {
    const party = setup({ date: PARTY });
    await party.controller.restore(null);
    expect(party.root.dataset.theme).toBe('heracross');
    expect(party.controller.partyOffer()).toBe(false);
    const after = setup({ date: AFTER });
    await after.controller.restore(null);
    expect(after.root.dataset.theme).toBe('mimikyu');
  });

  it('logado sem escolha: vê o Heracross, sem convite e sem gravar nada', async () => {
    const { controller, root, api, storage } = setup({ date: PARTY });
    await controller.restore('u1');
    expect(root.dataset.theme).toBe('heracross');
    expect(controller.partyOffer()).toBe(false);
    expect(api.save).not.toHaveBeenCalled();
    expect(storage.data.has(THEME_STORAGE_KEY)).toBe(false);
  });

  it('logado com escolha: fica no tema dele e recebe o convite uma vez no dia', async () => {
    const { controller, root } = setup({ date: PARTY, saved: { u1: 'zoroark' } });
    await controller.restore('u1');
    expect(root.dataset.theme).toBe('zoroark');
    expect(controller.partyOffer()).toBe(true);
    controller.declineParty();
    expect(controller.partyOffer()).toBe(false);
    expect(root.dataset.theme).toBe('zoroark');
  });

  it('"Experimentar": Heracross só hoje, sem gravar na conta nem na chave do tema; amanhã volta o salvo', async () => {
    const saved = { u1: 'zoroark' };
    const today = setup({ date: PARTY, saved });
    await today.controller.restore('u1');
    today.controller.acceptParty();
    expect(today.root.dataset.theme).toBe('heracross');
    expect(today.controller.partyOffer()).toBe(false);
    expect(today.api.save).not.toHaveBeenCalled();
    expect(today.storage.getItem(THEME_STORAGE_KEY)).toBe('zoroark');
    expect(today.storage.getItem(PARTY_STORAGE_KEY)).toBe('2026-10-9|try');

    // Recarregando no mesmo dia, o "experimentar" continua; no dia seguinte, o tema salvo volta.
    const reload = setup({ date: PARTY, saved });
    reload.storage.setItem(PARTY_STORAGE_KEY, '2026-10-9|try');
    await reload.controller.restore('u1');
    expect(reload.root.dataset.theme).toBe('heracross');
    const tomorrow = setup({ date: AFTER, saved });
    tomorrow.storage.setItem(PARTY_STORAGE_KEY, '2026-10-9|try');
    await tomorrow.controller.restore('u1');
    expect(tomorrow.root.dataset.theme).toBe('zoroark');
    expect(tomorrow.controller.partyOffer()).toBe(false);
  });

  it('escolher outro tema no seletor depois de experimentar encerra a festa', async () => {
    const { controller, storage, root } = setup({ date: PARTY, saved: { u1: 'zoroark' } });
    await controller.restore('u1');
    controller.acceptParty();
    await controller.choose('serperior');
    expect(root.dataset.theme).toBe('serperior');
    expect(storage.getItem(PARTY_STORAGE_KEY)).toBe('2026-10-9|no');
  });

  it('quem já tem o Heracross salvo não recebe convite', async () => {
    const { controller } = setup({ date: PARTY, saved: { u1: 'heracross' } });
    await controller.restore('u1');
    expect(controller.partyOffer()).toBe(false);
  });
});

describe('Dia dos Namorados (12/6)', () => {
  const DAY = new Date(2027, 5, 12, 10);
  const AFTER = new Date(2027, 5, 13, 10);

  it('visitante e logado sem escolha veem o Maushold; no dia seguinte, a Festa Junina', async () => {
    const guest = setup({ date: DAY });
    await guest.controller.restore(null);
    expect(guest.root.dataset.theme).toBe('maushold');
    const fresh = setup({ date: DAY });
    await fresh.controller.restore('u1');
    expect(fresh.root.dataset.theme).toBe('maushold');
    expect(fresh.controller.partyOffer()).toBe(false);
    expect(fresh.api.save).not.toHaveBeenCalled();
    const after = setup({ date: AFTER });
    await after.controller.restore(null);
    expect(after.root.dataset.theme).toBe('alcremie');
  });

  it('logado com escolha: convite; "Experimentar" vale só hoje, sem gravar', async () => {
    const saved = { u1: 'heracross' };
    const today = setup({ date: DAY, saved });
    await today.controller.restore('u1');
    expect(today.root.dataset.theme).toBe('heracross');
    expect(today.controller.partyOffer()).toBe(true);
    today.controller.acceptParty();
    expect(today.root.dataset.theme).toBe('maushold');
    expect(today.api.save).not.toHaveBeenCalled();
    expect(today.storage.getItem(PARTY_STORAGE_KEY)).toBe('2027-6-12|try');
    const tomorrow = setup({ date: AFTER, saved });
    tomorrow.storage.setItem(PARTY_STORAGE_KEY, '2027-6-12|try');
    await tomorrow.controller.restore('u1');
    expect(tomorrow.root.dataset.theme).toBe('heracross');
  });
});

describe('readStoredTheme', () => {
  it('id inválido no localStorage cai para smeargle', () => {
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'missingno' }))).toBe('smeargle');
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: '' }))).toBe('smeargle');
    expect(readStoredTheme(fakeStorage())).toBe('smeargle');
  });

  it('armazenamento que lança erro também cai para smeargle', () => {
    const broken = { getItem: () => { throw new Error('bloqueado'); } };
    expect(readStoredTheme(broken)).toBe('smeargle');
  });

  it('id válido é mantido', () => {
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'zoroark' }))).toBe('zoroark');
  });
});

describe('createThemeController', () => {
  it.each([
    [new Date(2026, 3, 2), 'scorbunny'],
    [new Date(2026, 3, 30), 'scorbunny'],
    [new Date(2027, 0, 1), 'wailord'],
    [new Date(2027, 0, 31), 'wailord'],
    [new Date(2027, 1, 27), 'pikachu'],
    [new Date(2027, 1, 26), 'smeargle'],
    [new Date(2027, 1, 28), 'smeargle'],
    [new Date(2026, 5, 1), 'alcremie'],
    [new Date(2026, 4, 4), 'serperior'],
    [new Date(2026, 8, 1), 'smeargle'],
    [new Date(2026, 8, 30), 'smeargle'],
    [new Date(2027, 3, 1), 'zoroark'],
    [new Date(2027, 3, 2), 'scorbunny'],
    [new Date(2027, 2, 31), 'nickit'],
    [new Date(2026, 5, 30), 'alcremie'],
    [new Date(2026, 9, 1), 'mimikyu'],
    [new Date(2026, 9, 31), 'mimikyu'],
    [new Date(2026, 4, 31), 'eevee'],
    [new Date(2026, 10, 1), 'mr-rime'],
    [new Date(2026, 11, 1), 'delibird'],
    [new Date(2026, 11, 31), 'delibird'],
    [new Date(2026, 2, 31), 'nickit'],
  ])('visitante em %s vê o tema %s', async (date, expected) => {
    const { controller, root, storage } = setup({ stored: 'zoroark', date });
    await controller.restore(null);
    expect(root.dataset.theme).toBe(expected);
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('conta sem linha em dezembro fica no Natal; com tema salvo, fica no dela', async () => {
    const { controller, root } = setup({ saved: { b: 'groudon' }, date: new Date(2026, 11, 8) });
    await controller.restore('a');
    expect(root.dataset.theme).toBe('delibird');
    await controller.restore('b');
    expect(root.dataset.theme).toBe('groudon');
  });

  it('conta com tema salvo: aplica e espelha no localStorage', async () => {
    const { controller, root, storage } = setup({ saved: { a: 'groudon' } });
    await controller.restore('a');
    expect(root.dataset.theme).toBe('groudon');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('groudon');
  });

  it('conta sem linha em user_settings: fica no smeargle e não grava nada', async () => {
    const { controller, root, storage, api } = setup({ stored: 'wailord' });
    await controller.restore('novo');
    expect(root.dataset.theme).toBe('smeargle');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(api.save).not.toHaveBeenCalled();
  });

  it('escolher aplica na hora, guarda e faz o upsert', async () => {
    const { controller, root, storage, api } = setup();
    await controller.restore('a');
    const pending = controller.choose('empoleon');
    expect(root.dataset.theme).toBe('empoleon');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('empoleon');
    await expect(pending).resolves.toBe(true);
    expect(api.save).toHaveBeenCalledWith('a', 'empoleon');
  });

  it('erro no upsert reverte ao tema anterior e avisa', async () => {
    const { controller, root, storage, onSaveError } = setup({ saved: { a: 'chandelure' }, saveError: new Error('rede') });
    await controller.restore('a');
    await expect(controller.choose('wailord')).resolves.toBe(false);
    expect(root.dataset.theme).toBe('chandelure');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('chandelure');
    expect(onSaveError).toHaveBeenCalledOnce();
  });

  it('erro no upsert de quem nunca salvou volta ao smeargle sem deixar chave', async () => {
    const { controller, root, storage } = setup({ saveError: new Error('rede') });
    await controller.restore('novo');
    await controller.choose('zoroark');
    expect(root.dataset.theme).toBe('smeargle');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('banco sem o id (CHECK, 23514) mantém o tema aplicado e só avisa', async () => {
    const error = Object.assign(new Error('violates check constraint'), { code: '23514' });
    const { controller, root, storage, onSaveError } = setup({ saved: { a: 'groudon' }, saveError: error });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await controller.restore('a');
    await expect(controller.choose('delibird')).resolves.toBe(false);
    expect(root.dataset.theme).toBe('delibird');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('delibird');
    expect(onSaveError).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('logout limpa a chave e volta ao smeargle', async () => {
    const { controller, root, storage } = setup({ saved: { a: 'groudon' } });
    await controller.restore('a');
    await controller.restore(null);
    expect(root.dataset.theme).toBe('smeargle');
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('visitante não troca de tema', async () => {
    const { controller, root, api } = setup();
    await controller.restore(null);
    await expect(controller.choose('groudon')).resolves.toBe(false);
    expect(root.dataset.theme).toBe('smeargle');
    expect(api.save).not.toHaveBeenCalled();
  });

  it('outro usuário no mesmo navegador não herda o tema do anterior', async () => {
    const { controller, root } = setup({ saved: { a: 'groudon' } });
    await controller.restore('a');
    await controller.restore('b');
    expect(root.dataset.theme).toBe('smeargle');
  });

  it('a resposta atrasada de uma conta que já saiu é ignorada', async () => {
    const { controller, root, api } = setup({ saved: { a: 'groudon' } });
    let release;
    api.fetch.mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve('groudon'); }));
    const slow = controller.restore('a');
    await controller.restore(null);
    release();
    await slow;
    expect(root.dataset.theme).toBe('smeargle');
  });

  it('id inválido na escolha é recusado', async () => {
    const { controller, api } = setup();
    await controller.restore('a');
    await expect(controller.choose('missingno')).resolves.toBe(false);
    expect(api.save).not.toHaveBeenCalled();
  });

  it('a troca liga a transição de cor só durante a troca', async () => {
    const { controller, root } = setup();
    await controller.restore('a');
    await controller.choose('zoroark');
    expect(root.classes.has('theme-switching')).toBe(true);
  });
});
