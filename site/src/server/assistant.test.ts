import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleEnd, handleMessage, handleStart } from './assistant';
import { seal, sessionLifetime, unseal } from './session';
import { post, salesforce, signedIn } from './testing';

const env = {
  AGENT_ENABLED: 'true',
  SALESFORCE_DOMAIN: 'example.my.salesforce.com',
  AGENT_CLIENT_ID: 'the-client-id',
  AGENT_CLIENT_SECRET: 'the-client-secret',
  AGENT_ID: '0XxAgent',
  AGENT_SESSION_SECRET: 'a-secret-that-is-long-enough-for-this',
};
const api = 'https://api.salesforce.com/einstein/ai-agent/v1';
const question = 'What has Swayam built?';
const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  log.mockClear();
});

const started = () => Response.json({ sessionId: 'raw-session-id', messages: [] });
const says =
  (...messages: object[]) =>
  () =>
    Response.json({ messages });
const inform = (message: string) => ({ type: 'Inform', message });
const reference = (startedAt = Date.now() - 1000) =>
  seal({ id: 'raw-session-id', startedAt }, env.AGENT_SESSION_SECRET);
const ask = (text: unknown = question, session = reference()) => post({ session, text });

describe('starting a session', () => {
  it('returns a sealed reference and keeps the ID and the token', async () => {
    const send = salesforce(signedIn, started);

    const response = await handleStart(post({}), env, send);

    const text = await response.text();
    expect(response.status).toBe(200);
    expect(text).not.toMatch(/raw-session-id|the-token/);
    const { session } = JSON.parse(text) as { session: string };
    expect(unseal(session, env.AGENT_SESSION_SECRET)?.id).toBe('raw-session-id');

    const [url, init] = send.mock.calls[1] ?? [];
    expect(url).toBe(`${api}/agents/0XxAgent/sessions`);
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer the-token' });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      externalSessionKey: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
      instanceConfig: { endpoint: 'https://example.my.salesforce.com' },
      bypassUser: true,
    });
  });
});

describe('asking a question', () => {
  it('passes it on and returns only the text of the answer', async () => {
    const send = salesforce(
      signedIn,
      says({ type: 'ProgressIndicator' }, inform(' An integration. '), inform('And a form.')),
    );

    const response = await handleMessage(ask(`  ${question} `), env, send);

    expect(await response.json()).toEqual({ reply: 'An integration.\n\nAnd a form.' });
    const [url, init] = send.mock.calls[1] ?? [];
    expect(url).toBe(`${api}/sessions/raw-session-id/messages`);
    const { message } = JSON.parse(String(init?.body)) as { message: Record<string, unknown> };
    expect(message).toMatchObject({ type: 'Text', text: question });
    expect(message['sequenceId']).toBeGreaterThanOrEqual(1000);
  });

  it.each([
    ['is empty', ' '],
    ['is too long', 'a'.repeat(501)],
    ['is not text', 5],
  ])('refuses a question that %s', async (_name, text) => {
    const send = salesforce();
    const response = await handleMessage(ask(text), env, send);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid', fields: ['text'] });
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['is too old', reference(Date.now() - sessionLifetime - 1)],
    ['was invented', 'raw-session-id'],
  ])('asks for a new session when the reference %s', async (_name, session) => {
    const send = salesforce();
    const response = await handleMessage(ask(question, session), env, send);
    expect(response.status).toBe(410);
    expect(send).not.toHaveBeenCalled();
  });

  it('asks for a new session when Salesforce has ended the old one', async () => {
    const send = salesforce(signedIn, () => Response.json({}, { status: 404 }));
    expect((await handleMessage(ask(), env, send)).status).toBe(410);
  });
});

describe('ending a session', () => {
  it('tells Salesforce', async () => {
    const send = salesforce(signedIn, says({ type: 'SessionEnded' }));

    const response = await handleEnd(post({ session: reference() }), env, send);

    expect(response.status).toBe(200);
    const [url, init] = send.mock.calls[1] ?? [];
    expect(url).toBe(`${api}/sessions/raw-session-id`);
    expect(init).toMatchObject({
      method: 'DELETE',
      headers: { 'x-session-end-reason': 'UserRequest' },
    });
  });

  it.each([
    ['the reference is wrong', 'invented', []],
    ['Salesforce fails', reference(), [signedIn, () => new Response('', { status: 500 })]],
  ])('has nothing to say when %s', async (_name, session, answers) => {
    const response = await handleEnd(post({ session }), env, salesforce(...answers));
    expect(await response.json()).toEqual({ ended: true });
  });
});

describe.each([
  ['start', handleStart, () => post({}, { origin: 'https://other.example' })],
  ['message', handleMessage, () => post({}, { origin: 'https://other.example' })],
  ['end', handleEnd, () => post({}, { origin: 'https://other.example' })],
])('the %s endpoint', (_name, handle, request) => {
  it('refuses other sites', async () => {
    const send = salesforce();
    expect((await handle(request(), env, send)).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('when Salesforce fails', () => {
  const problem = (status: number) => () =>
    Response.json({ status, error: 'SomeException', message: question }, { status });

  it.each([
    ['is not set up', { AGENT_CLIENT_ID: '' }, []],
    ['has no session secret', { AGENT_SESSION_SECRET: 'short' }, []],
    ['times out', {}, [signedIn, () => new DOMException('Too slow', 'TimeoutError')]],
    ['refuses the token', {}, [signedIn, problem(401)]],
    ['has no allowance left', {}, [signedIn, problem(429)]],
    ['is busy', {}, [signedIn, problem(423)]],
    ['answers without text', {}, [signedIn, says({ type: 'Failure', message: question })]],
  ])('says only that it is unavailable when it %s', async (_name, change, answers) => {
    const session = reference();

    const response = await handleMessage(
      ask(question, session),
      { ...env, ...change },
      salesforce(...answers),
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'unavailable' });
    const logged = log.mock.calls.flat().join('\n');
    expect(logged).toMatch(/^Assistant: /);
    for (const secret of [question, session, 'raw-session-id', 'the-token', 'the-client-secret']) {
      expect(logged).not.toContain(secret);
    }
  });

  it.each([
    ['the agent ID is missing', { AGENT_ID: '' }, []],
    ['the session secret is missing', { AGENT_SESSION_SECRET: '' }, []],
    ['the agent does not exist', {}, [signedIn, problem(400)]],
  ])('starts no session when %s', async (_name, change, answers) => {
    const response = await handleStart(post({}), { ...env, ...change }, salesforce(...answers));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'unavailable' });
  });
});

it('answers nothing and calls nobody when the assistant is off', async () => {
  const send = salesforce();
  const off = { ...env, AGENT_ENABLED: 'false' };

  const responses = await Promise.all([
    handleStart(post({}), off, send),
    handleMessage(ask(), off, send),
    handleEnd(post({ session: reference() }), off, send),
  ]);

  expect(responses.map(({ status }) => status)).toEqual([503, 503, 503]);
  expect(send).not.toHaveBeenCalled();
});
