import { z } from 'astro/zod';

/**
 * Signs in to Salesforce with the OAuth client credentials flow and sends requests. No person
 * signs in: an external client app acts as a user that can do only one job.
 */

export type Environment = Readonly<Record<string, string | undefined>>;

export interface Connection {
  domain: string;
  clientId: string;
  clientSecret: string;
}

/** A failure that may be gone in a moment, such as a timeout. */
export class TemporaryError extends Error {}

/** Each job has an external client app of its own, so the names of its settings differ. */
export function readConnection(
  env: Environment,
  clientIdName: string,
  clientSecretName: string,
): Connection {
  const names = ['SALESFORCE_DOMAIN', clientIdName, clientSecretName];
  const [domain = '', clientId = '', clientSecret = ''] = names.map(
    (name) => env[name]?.trim() ?? '',
  );
  const missing = names.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Salesforce is needed, but these are not set: ${missing.join(', ')}.`);
  }
  // The secret is sent to this address, so a mistake here must not reach another server.
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.my\.salesforce\.com$/.test(domain)) {
    throw new Error(
      'SALESFORCE_DOMAIN must be a host name such as example.my.salesforce.com, without https://.',
    );
  }
  return { domain, clientId, clientSecret };
}

export interface Call {
  /** What the request does, for the log. */
  step: string;
  url: string;
  init: RequestInit;
  /** In milliseconds. */
  timeout: number;
}

export async function request(
  send: typeof fetch,
  { step, url, init, timeout }: Call,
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

const tokenSchema = z.object({ access_token: z.string().min(1) });
const tokenErrorSchema = z.object({ error: z.string(), error_description: z.string().optional() });

/** Returns an access token. */
export async function signIn(
  send: typeof fetch,
  { domain, clientId, clientSecret }: Connection,
  timeout: number,
): Promise<string> {
  const { status, body } = await request(send, {
    step: 'Signing in to Salesforce',
    url: `https://${domain}/services/oauth2/token`,
    init: {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    },
    timeout,
  });
  const token = tokenSchema.safeParse(body);
  if (status !== 200 || !token.success) {
    const problem = tokenErrorSchema.safeParse(body).data;
    const reason = [problem?.error, problem?.error_description].filter(Boolean).join(', ');
    throw new Error(
      `Signing in to Salesforce failed: ${reason || `status ${status}`}. Check the client ID, the client secret and the run-as user of the external client app.`,
    );
  }
  return token.data.access_token;
}
