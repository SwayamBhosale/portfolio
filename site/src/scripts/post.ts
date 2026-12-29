export interface Reply {
  status: number;
  body: Record<string, unknown>;
}

/** Sends JSON to an endpoint of this site. Returns nothing when there was no usable answer. */
export async function post(
  path: string,
  body: Record<string, unknown>,
  timeout: number,
): Promise<Reply | undefined> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  } catch {
    return undefined;
  }
}
