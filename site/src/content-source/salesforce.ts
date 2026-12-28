import { z } from 'astro/zod';

/**
 * Reads the content document from Salesforce with the OAuth client credentials flow. No person
 * signs in: the external client app acts as an integration user that can only read this content.
 */

export type Environment = Readonly<Record<string, string | undefined>>;

interface Options {
  fetch?: typeof fetch;
  /** Waits before another attempt. Tests replace it. */
  wait?: (milliseconds: number) => Promise<unknown>;
}

const contentPath = '/services/apexrest/portfolio/v1/content';
const timeout = 15_000;
/** The wait before the second and third attempt. After that the build stops. */
const pauses = [1_000, 4_000];

/** A failure that may be gone in a moment, such as a timeout. Everything else fails at once. */
class TemporaryError extends Error {}

function readSettings(env: Environment) {
  const names = ['SALESFORCE_DOMAIN', 'SALESFORCE_CLIENT_ID', 'SALESFORCE_CLIENT_SECRET'] as const;
  const missing = names.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `CONTENT_SOURCE is "salesforce", but these are not set: ${missing.join(', ')}.`,
    );
  }
  const [domain, clientId, clientSecret] = names.map((name) => env[name]?.trim() ?? '') as [
    string,
    string,
    string,
  ];
  // The secret is sent to this address, so a mistake here must not reach another server.
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.my\.salesforce\.com$/.test(domain)) {
    throw new Error(
      'SALESFORCE_DOMAIN must be a host name such as example.my.salesforce.com, without https://.',
    );
  }
  return { domain, clientId, clientSecret };
}

const tokenSchema = z.object({ access_token: z.string().min(1) });
const tokenErrorSchema = z.object({ error: z.string(), error_description: z.string().optional() });

async function request(
  send: typeof fetch,
  step: string,
  url: string,
  init: RequestInit,
): Promise<{ status: number; body: unknown }> {
  let response: Response;
  let text: string;
  try {
    response = await send(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });
    text = await response.text();
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    const reason = timedOut ? `no answer within ${timeout / 1000} seconds` : 'no connection';
    throw new TemporaryError(`${step} failed: ${reason}.`, { cause: error });
  }
  if (response.status === 429 || response.status >= 500) {
    throw new TemporaryError(`${step} failed: Salesforce answered with ${response.status}.`);
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // A sleeping or moved org answers with an HTML page.
    throw new Error(
      `${step} failed: Salesforce answered with ${response.status} and no JSON. Check SALESFORCE_DOMAIN and that the org is active.`,
    );
  }
  return { status: response.status, body };
}

async function attempt(env: Environment, send: typeof fetch): Promise<unknown> {
  const { domain, clientId, clientSecret } = readSettings(env);

  const signIn = await request(
    send,
    'Signing in to Salesforce',
    `https://${domain}/services/oauth2/token`,
    {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    },
  );
  const token = tokenSchema.safeParse(signIn.body);
  if (signIn.status !== 200 || !token.success) {
    const problem = tokenErrorSchema.safeParse(signIn.body).data;
    const reason = [problem?.error, problem?.error_description].filter(Boolean).join(', ');
    throw new Error(
      `Signing in to Salesforce failed: ${reason || `status ${signIn.status}`}. Check SALESFORCE_CLIENT_ID, SALESFORCE_CLIENT_SECRET and the run-as user of the external client app.`,
    );
  }

  const content = await request(send, 'Reading the content', `https://${domain}${contentPath}`, {
    headers: { Authorization: `Bearer ${token.data.access_token}` },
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
