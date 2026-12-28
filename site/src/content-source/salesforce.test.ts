import { beforeEach, describe, expect, it, vi } from 'vitest';
import portfolio from '../../content/portfolio.json';
import { parseContent } from './content';
import { readFromSalesforce } from './salesforce';

const env = {
  SALESFORCE_DOMAIN: 'example-dev-ed.develop.my.salesforce.com',
  SALESFORCE_CLIENT_ID: 'the-client-id',
  SALESFORCE_CLIENT_SECRET: 'the-client-secret',
};

beforeEach(() => {
  // Each new attempt is announced in the build log.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

type Answer = Response | Error;

const json =
  (body: unknown, status = 200) =>
  () =>
    Response.json(body, { status });
const token = json({ access_token: 'the-token' });

/** Answers the calls in order, and records them. The waits between attempts are skipped. */
function salesforce(...answers: (() => Answer)[]) {
  const fetch = vi.fn<typeof globalThis.fetch>(() => {
    const answer = answers.shift()?.();
    if (!answer) throw new Error('An unexpected call');
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
  const wait = vi.fn(() => Promise.resolve());
  return {
    fetch,
    wait,
    read: (changes = {}) => readFromSalesforce({ ...env, ...changes }, { fetch, wait }),
  };
}

describe('reading from Salesforce', () => {
  it('signs in once and returns content that the site accepts', async () => {
    const { fetch, read } = salesforce(token, json(portfolio));

    const content = parseContent(await read(), 'salesforce');

    expect(content.candidate.name).toBe('Swayam Bhosale');
    expect(fetch).toHaveBeenCalledTimes(2);
    const [signIn, request] = fetch.mock.calls;
    expect(signIn?.[0]).toBe(`https://${env.SALESFORCE_DOMAIN}/services/oauth2/token`);
    expect(String(signIn?.[1]?.body)).toBe(
      'grant_type=client_credentials&client_id=the-client-id&client_secret=the-client-secret',
    );
    expect(request?.[0]).toBe(
      `https://${env.SALESFORCE_DOMAIN}/services/apexrest/portfolio/v1/content`,
    );
    expect(request?.[1]?.headers).toEqual({ Authorization: 'Bearer the-token' });
  });
});

describe('when reading from Salesforce fails', () => {
  const timeoutError = () => new DOMException('The operation timed out.', 'TimeoutError');
  const status = (code: number) => json({ message: 'Try later' }, code);

  it.each([
    ['a timeout', timeoutError],
    ['a lost connection', () => new TypeError('fetch failed')],
    ['a server error', status(503)],
    ['too many requests', status(429)],
  ])('tries again after %s', async (_name, failure) => {
    const { fetch, wait, read } = salesforce(failure, token, failure, token, json(portfolio));
    await expect(read()).resolves.toEqual(portfolio);
    expect(fetch).toHaveBeenCalledTimes(5);
    expect(wait.mock.calls).toEqual([[1000], [4000]]);
  });

  it('stops after three attempts and says what went wrong', async () => {
    const { fetch, read } = salesforce(status(503), timeoutError, status(500));
    await expect(read()).rejects.toThrow(
      'Signing in to Salesforce failed: Salesforce answered with 500',
    );
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not try again with wrong credentials, and never shows the secret', async () => {
    const { fetch, read } = salesforce(
      json({ error: 'invalid_client', error_description: 'invalid client credentials' }, 400),
    );
    const error = await read().catch((reason: unknown) => reason);
    expect(String(error)).toContain('invalid_client, invalid client credentials');
    expect(String(error)).not.toContain(env.SALESFORCE_CLIENT_SECRET);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('names the permission set when the user has no access', async () => {
    const { fetch, read } = salesforce(token, json({ error: 'No access' }, 403));
    await expect(read()).rejects.toThrow('Portfolio Site Read');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('explains an answer that is not JSON', async () => {
    const { read } = salesforce(() => new Response('<html>Down for maintenance</html>'));
    await expect(read()).rejects.toThrow('no JSON');
  });

  it.each(['SALESFORCE_DOMAIN', 'SALESFORCE_CLIENT_ID', 'SALESFORCE_CLIENT_SECRET'])(
    'names the missing setting %s before it calls anything',
    async (name) => {
      const { fetch, read } = salesforce();
      await expect(read({ [name]: ' ' })).rejects.toThrow(`not set: ${name}.`);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    'https://example.my.salesforce.com',
    'example.com',
    'example.com/.my.salesforce.com',
    'example.my.salesforce.com.example.com',
  ])('never sends the secret to %s', async (domain) => {
    const { fetch, read } = salesforce();
    await expect(read({ SALESFORCE_DOMAIN: domain })).rejects.toThrow('must be a host name');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('refuses to follow a redirect with the secret', async () => {
    const { fetch, read } = salesforce(token, json(portfolio));
    await read();
    expect(fetch.mock.calls.map(([, init]) => init?.redirect)).toEqual(['error', 'error']);
  });
});

describe('content from Salesforce that the site cannot use', () => {
  it('stops when the org has no candidate', async () => {
    const { read } = salesforce(token, json({ ...portfolio, candidate: undefined }));
    const document = await read();
    expect(() => parseContent(document, 'salesforce')).toThrow(/"salesforce" source.*candidate/s);
  });

  it('stops when a record has a field that the site does not know', async () => {
    const { read } = salesforce(token, json({ ...portfolio, secretNotes: [] }));
    const document = await read();
    expect(() => parseContent(document, 'salesforce')).toThrow('secretNotes');
  });
});
