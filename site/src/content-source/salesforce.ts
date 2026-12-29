import {
  readConnection,
  request,
  signIn,
  TemporaryError,
  type Environment,
} from '../salesforce/client.ts';

/** Reads the content document from Salesforce, as an integration user that can only read it. */

interface Options {
  fetch?: typeof fetch;
  /** Waits before another attempt. Tests replace it. */
  wait?: (milliseconds: number) => Promise<unknown>;
}

const contentPath = '/services/apexrest/portfolio/v1/content';
const timeout = 15_000;
/** The wait before the second and third attempt. After that the build stops. */
const pauses = [1_000, 4_000];

async function attempt(env: Environment, send: typeof fetch): Promise<unknown> {
  const connection = readConnection(env, 'SALESFORCE_CLIENT_ID', 'SALESFORCE_CLIENT_SECRET');
  const token = await signIn(send, connection, timeout);
  const content = await request(send, {
    step: 'Reading the content',
    url: `https://${connection.domain}${contentPath}`,
    init: { headers: { Authorization: `Bearer ${token}` } },
    timeout,
  });
  if (content.status !== 200) {
    throw new Error(
      `Reading the content failed: Salesforce answered with ${content.status}. Check that the integration user has the permission set "Portfolio Site Read".`,
    );
  }
  return content.body;
}

export async function readFromSalesforce(
  env: Environment,
  {
    fetch: send = fetch,
    wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
  }: Options = {},
): Promise<unknown> {
  for (const pause of pauses) {
    try {
      return await attempt(env, send);
    } catch (error) {
      if (!(error instanceof TemporaryError)) throw error;
      console.warn(`${error.message} Trying again in ${pause / 1000} s.`);
      await wait(pause);
    }
  }
  return attempt(env, send);
}
