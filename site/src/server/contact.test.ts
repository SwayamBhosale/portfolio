import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleContact } from './contact';

const env = {
  CONTACT_ENABLED: 'true',
  SALESFORCE_DOMAIN: 'example.my.salesforce.com',
  SALESFORCE_CLIENT_ID: 'the-client-id',
  SALESFORCE_CLIENT_SECRET: 'the-client-secret',
};
const message = {
  name: 'Ada',
  email: 'ada@example.com',
  company: 'Company',
  message: 'Hello.\nCan we talk?',
};
const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  log.mockClear();
});

const signedIn = () => Response.json({ access_token: 'the-token' });
const published = () => Response.json({ success: true }, { status: 201 });

function salesforce(...answers: (() => Response | Error)[]) {
  return vi.fn<typeof fetch>(() => {
    const answer = answers.shift()?.();
    if (!answer) throw new Error('An unexpected call');
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://site.example/api/contact', {
    method: 'POST',
    headers: {
      host: 'site.example',
      origin: 'https://site.example',
      'content-type': 'application/json',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('sending a message', () => {
  it('publishes one event with the values of the form', async () => {
    const send = salesforce(signedIn, published);

    const response = await handleContact(post({ ...message, name: '  Ada ' }), env, send);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ sent: true });
    const [url, init] = send.mock.calls[1] ?? [];
    expect(url).toBe(
      'https://example.my.salesforce.com/services/data/v68.0/sobjects/Portfolio_Contact__e',
    );
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer the-token' });
    expect(JSON.parse(String(init?.body))).toEqual({
      Sender_Name__c: 'Ada',
      Sender_Email__c: 'ada@example.com',
      Company__c: 'Company',
      Message__c: 'Hello.\nCan we talk?',
    });
  });

  it.each([undefined, '', '  '])('leaves out the company when it is %j', async (company) => {
    const send = salesforce(signedIn, published);
    expect((await handleContact(post({ ...message, company }), env, send)).status).toBe(200);
    expect(String(send.mock.calls[1]?.[1]?.body)).not.toContain('Company__c');
  });

  it('accepts the longest message in any alphabet', async () => {
    const send = salesforce(signedIn, published);
    const long = { ...message, message: 'न'.repeat(2000) };
    expect((await handleContact(post(long), env, send)).status).toBe(200);
  });

  it('drops a message that fills in the hidden field, and does not say so', async () => {
    const send = salesforce();
    const response = await handleContact(post({ ...message, subject: 'Buy now' }), env, send);
    expect(await response.json()).toEqual({ sent: true });
    expect(send).not.toHaveBeenCalled();
  });
});

describe('refusing a request before Salesforce is called', () => {
  it.each([
    ['name', { name: ' ' }],
    ['name', { name: 'a'.repeat(101) }],
    ['name', { name: 'Ada\r\nBcc: other@example.com' }],
    ['email', { email: 'ada' }],
    ['email', { email: `${'a'.repeat(250)}@example.com` }],
    ['company', { company: 'a'.repeat(101) }],
    ['message', { message: '' }],
    ['message', { message: 'a'.repeat(2001) }],
    ['message', { message: 5 }],
  ])('names the field %s', async (field, change) => {
    const send = salesforce();
    const response = await handleContact(post({ ...message, ...change }), env, send);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid', fields: [field] });
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    [403, 'another site', message, { origin: 'https://other.example' }],
    [403, 'a hidden origin', message, { origin: 'null' }],
    [403, 'no origin', message, { origin: '' }],
    [415, 'a plain form', message, { 'content-type': 'text/plain' }],
    [413, 'a large body', { ...message, message: 'a'.repeat(20_000) }, {}],
    [400, 'broken JSON', '{', {}],
    [400, 'an unknown field', { ...message, admin: true }, {}],
  ])('answers with %i to %s', async (status, _name, body, headers) => {
    const send = salesforce();
    expect((await handleContact(post(body, headers), env, send)).status).toBe(status);
    expect(send).not.toHaveBeenCalled();
  });
});

it('answers that it is unavailable when it is switched off', async () => {
  const send = salesforce();
  const response = await handleContact(post(message), { ...env, CONTACT_ENABLED: 'false' }, send);
  expect(response.status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});

describe('when Salesforce fails', () => {
  it.each([
    ['is not set up', { SALESFORCE_CLIENT_SECRET: '' }, []],
    ['times out', {}, [() => new DOMException('Too slow', 'TimeoutError')]],
    [
      'refuses the sign-in',
      {},
      [() => Response.json({ error: 'invalid_client' }, { status: 400 })],
    ],
    ['has an error', {}, [signedIn, () => new Response('', { status: 503 })]],
    [
      'refuses the event',
      {},
      [
        signedIn,
        () => Response.json([{ errorCode: 'BAD', message: message.message }], { status: 400 }),
      ],
    ],
  ])('says only that it is unavailable when it %s', async (_name, change, answers) => {
    const send = salesforce(...answers);

    const response = await handleContact(post(message), { ...env, ...change }, send);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'unavailable' });
    expect(send).toHaveBeenCalledTimes(answers.length);
    const logged = log.mock.calls.flat().join('\n');
    expect(logged).toMatch(/^Contact: /);
    for (const value of [...Object.values(message), env.SALESFORCE_CLIENT_SECRET, 'the-token']) {
      expect(logged).not.toContain(value);
    }
  });
});
