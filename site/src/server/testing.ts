import { vi } from 'vitest';

/** Answers the calls to Salesforce in order. A call that was not expected fails the test. */
export function salesforce(...answers: (() => Response | Error)[]) {
  return vi.fn<typeof fetch>(() => {
    const answer = answers.shift()?.();
    if (!answer) throw new Error('An unexpected call');
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  });
}

export const signedIn = (): Response => Response.json({ access_token: 'the-token' });

/** A request as the browser sends it from a page of the site. */
export function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://site.example/api', {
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
