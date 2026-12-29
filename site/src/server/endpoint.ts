import type { z } from 'astro/zod';

/** What every endpoint shares: strict input, and answers that say nothing about the inside. */

/** Answers must never be stored, because each one belongs to one visitor. */
export const answer = (status: number, body: Record<string, unknown>): Response =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * A browser always names the page a POST request comes from, and a page cannot change that. This
 * keeps other sites from using the endpoints. It does not stop a program, so there are limits too.
 */
function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  return (
    Boolean(origin && URL.canParse(origin)) &&
    new URL(origin ?? '').host === request.headers.get('host')
  );
}

/** Reads the body and stops as soon as it is too large. The stated length may be missing or wrong. */
async function readText(request: Request, limit: number): Promise<string | undefined> {
  if (Number(request.headers.get('content-length')) > limit) return undefined;
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > limit) return undefined;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/** Returns the checked input, or the answer to send when something is wrong with it. */
export async function readInput<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  limit: number,
): Promise<{ input: z.output<Schema> } | { refusal: Response }> {
  if (!isFromThisSite(request)) return { refusal: answer(403, { error: 'forbidden' }) };
  if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
    return { refusal: answer(415, { error: 'unsupported' }) };
  }
  const text = await readText(request, limit);
  if (text === undefined) return { refusal: answer(413, { error: 'too-large' }) };

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { refusal: answer(400, { error: 'invalid' }) };
  }
  const { data, error, success } = schema.safeParse(body);
  if (success) return { input: data };
  const fields = [...new Set(error.issues.map(({ path }) => path[0]).filter(Boolean))];
  return { refusal: answer(400, { error: 'invalid', fields }) };
}

/** Writes why something failed. Never pass anything here that a visitor typed. */
export function logFailure(area: string, error: unknown): void {
  console.error(`${area}: ${error instanceof Error ? error.message : 'unknown error'}`);
}
