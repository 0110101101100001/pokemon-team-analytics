import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchTeamRecommendation } from './api';
import { supabase } from './supabase';

vi.mock('./supabase', () => ({ supabase: { auth: { getSession: vi.fn() } } }));

const TEAM = ['Great Tusk', 'Kingambit'];
const answer = (status, body = {}) => fetch.mockResolvedValue(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  supabase.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'token-de-teste' } } });
});
afterEach(() => vi.unstubAllGlobals());

describe('fetchTeamRecommendation', () => {
  it.each([
    ['o tier da Smogon', { tier: 'gen9ou' }, { tier: 'gen9ou' }],
    ['as regras e o formato do Champions', { tier: 'gen9championsvgc2026regmc', champions: true }, { ruleset: 'champions', format: 'gen9championsvgc2026regmc' }],
  ])('manda o time com %s', async (_, options, expected) => {
    answer(200, { recommended: null });
    await expect(fetchTeamRecommendation({ team: TEAM, ...options })).resolves.toEqual({ recommended: null });
    const [url, request] = fetch.mock.calls[0];
    expect(url).toMatch(/\/api\/recommend$/);
    expect(request.headers.Authorization).toBe('Bearer token-de-teste');
    expect(JSON.parse(request.body)).toEqual({ team: TEAM, limit: 10, ...expected });
  });

  it.each([
    [401, 'Sua sessão terminou'],
    [429, 'Espere um minuto'],
    [500, 'não conseguiu responder'],
  ])('HTTP %i vira uma mensagem para a tela', async (status, message) => {
    answer(status);
    await expect(fetchTeamRecommendation({ team: TEAM, tier: 'gen9ou' })).rejects.toThrow(message);
  });

  it('sem resposta (rede ou limite de tempo) ou sem sessão, também', async () => {
    fetch.mockRejectedValue(new DOMException('signal timed out', 'TimeoutError'));
    await expect(fetchTeamRecommendation({ team: TEAM, tier: 'gen9ou' })).rejects.toThrow('O servidor não respondeu.');
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    await expect(fetchTeamRecommendation({ team: TEAM, tier: 'gen9ou' })).rejects.toThrow('Entre de novo');
  });
});
