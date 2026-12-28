import { describe, expect, it, vi } from 'vitest';
import portfolio from '../../content/portfolio.json';
import { parseContent } from './content';
import { readFromSalesforce } from './salesforce';

const env = {
  SALESFORCE_DOMAIN: 'example-dev-ed.develop.my.salesforce.com',
  SALESFORCE_CLIENT_ID: 'the-client-id',
  SALESFORCE_CLIENT_SECRET: 'the-client-secret',
};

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
