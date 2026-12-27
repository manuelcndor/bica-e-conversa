import { createServer } from 'node:http';
import { once } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createTutor } from './tutor.js';

const client = globalThis.fetch;
const provider = vi.fn();
const owner = 'student@example.test';
const config = { BICA_FREE_GEMINI_KEY: 'free-key', BICA_TUTOR_EMAIL: owner, BICA_TUTOR_PLAN: 'free' };
const turn = { scene: 'sc_esplanada', message: 'Estou tomando café.', history: [] };
const answer = { correction: 'Estou a tomar café.', feedback: 'En Lisboa se usa estar a + infinitivo.', reply: 'Quer uma bica?' };
let server;
let url;

async function listen(env = config, verify = async () => owner) {
  server = createServer(createTutor(env, verify)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/';
}
function post(body = turn, token = 'session') {
  return client(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  });
}
function generated(data) {
  return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ ...data, feedback: undefined, feedbackEs: data.feedback }) }] } }] });
}

beforeEach(() => { vi.stubGlobal('fetch', provider); });
afterEach(() => {
  server.closeAllConnections();
  server.close();
  vi.unstubAllGlobals();
  provider.mockReset();
});

it.each(['BICA_FREE_GEMINI_KEY', 'BICA_TUTOR_EMAIL', 'BICA_TUTOR_PLAN'])('fails closed without %s', async field => {
  await listen({ ...config, [field]: '', GEMINI_API_KEY: 'ambient' });
  expect(await (await client(url)).json()).toEqual({ enabled: false });
  expect((await post()).status).toBe(503);
  expect(provider).not.toHaveBeenCalled();
});

it('rejects a missing or malformed token before any provider call', async () => {
  await listen(config, async () => { throw new Error('invalid'); });
  expect((await post(turn, '')).status).toBe(401);
  expect((await post()).status).toBe(401);
  expect(provider).not.toHaveBeenCalled();
});

it('only permits the configured learner', async () => {
  await listen(config, async () => 'other@example.test');
  expect((await post()).status).toBe(403);
  expect(provider).not.toHaveBeenCalled();
});

it('rejects unknown scenes, forged history, blank and oversized requests', async () => {
  await listen();
  for (const bad of [{ scene: 'other' }, { message: ' ' }, { message: 'x'.repeat(401) },
    { history: [null] }, { history: Array(6).fill({ message: 'abc', reply: 'ok' }) }]) {
    expect((await post({ ...turn, ...bad })).status).toBe(400);
  }
  expect((await post({ ...turn, message: 'x'.repeat(18000) })).status).toBe(413);
  expect(provider).not.toHaveBeenCalled();
});

it('uses a fixed model, course context and only the selected fields', async () => {
  await listen();
  provider.mockResolvedValueOnce(generated({ ...answer, extra: 'internal' }));
  const res = await post({ ...turn, model: 'other', history: [{ message: 'Olá', reply: 'Viva!', note: 'private' }] });
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(await res.json()).toEqual(answer);
  const [target, options] = provider.mock.calls[0];
  expect(target).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent');
  expect(options.headers['x-goog-api-key']).toBe('free-key');
  expect(options.headers.Authorization).toBeUndefined();
  expect(options.body).toContain('Ora viva!');
  expect(options.body).toContain('Olá');
  expect(options.body).not.toMatch(/private|session|student@example|free-key/);
});

it('pauses after quota exhaustion without retrying or changing models', async () => {
  await listen();
  provider.mockResolvedValueOnce(new Response(null, { status: 429 }));
  expect((await post()).status).toBe(429);
  expect((await post()).status).toBe(429);
  expect(provider).toHaveBeenCalledTimes(1);
});

it('does not echo upstream errors or incomplete output', async () => {
  await listen();
  provider.mockResolvedValueOnce(generated({ reply: 'missing fields' }))
    .mockResolvedValueOnce(new Response('private', { status: 403 }));
  expect((await post()).status).toBe(502);
  const res = await post();
  expect(res.status).toBe(502);
  expect(await res.text()).not.toMatch(/private|free-key/);
});

it('limits the number of requests per minute', async () => {
  await listen();
  provider.mockImplementation(async () => generated(answer));
  for (let i = 0; i < 5; i++) expect((await post()).status).toBe(200);
  expect((await post()).status).toBe(429);
  expect(provider).toHaveBeenCalledTimes(5);
});

it('marks an unchanged sentence as correct', async () => {
  await listen();
  provider.mockResolvedValueOnce(generated({ ...answer, correction: turn.message }));
  expect((await (await post()).json()).correction).toBe('');
});

it('accepts a case-insensitive Bearer authorization scheme', async () => {
  await listen();
  provider.mockResolvedValueOnce(generated(answer));
  const res = await client(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'bearer session' },
    body: JSON.stringify(turn),
  });
  expect(res.status).toBe(200);
});
