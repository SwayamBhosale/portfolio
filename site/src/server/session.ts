import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

/**
 * The browser gets a sealed reference instead of the session ID of Salesforce. It is encrypted, so
 * nobody can read the ID, and authenticated, so nobody can change or invent one. The server keeps
 * nothing, because two requests of one visitor can reach two different servers.
 */
export interface Session {
  id: string;
  /** When the session started, in milliseconds. */
  startedAt: number;
}

const algorithm = 'aes-256-gcm';
const ivLength = 12;
const tagLength = 16;
export const sessionLifetime = 30 * 60 * 1000;

function toKey(secret: string | undefined): Buffer {
  // A short secret could be guessed by trying, and then sessions could be forged.
  if (!secret || secret.length < 32) {
    throw new Error('AGENT_SESSION_SECRET must be set and have at least 32 characters.');
  }
  return Buffer.from(hkdfSync('sha256', secret, '', 'assistant session', 32));
}

export function seal({ id, startedAt }: Session, secret: string | undefined): string {
  const iv = randomBytes(ivLength);
  const cipher = createCipheriv(algorithm, toKey(secret), iv, { authTagLength: tagLength });
  const sealed = Buffer.concat([cipher.update(`${startedAt}.${id}`, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url');
}

/** Returns nothing for a reference that is too old, changed or made with another secret. */
export function unseal(
  reference: string,
  secret: string | undefined,
  now = Date.now(),
): Session | undefined {
  const key = toKey(secret);
  const bytes = Buffer.from(reference, 'base64url');
  if (bytes.length <= ivLength + tagLength) return undefined;
  let text: string;
  try {
    const decipher = createDecipheriv(algorithm, key, bytes.subarray(0, ivLength), {
      authTagLength: tagLength,
    });
    decipher.setAuthTag(bytes.subarray(ivLength, ivLength + tagLength));
    text = Buffer.concat([
      decipher.update(bytes.subarray(ivLength + tagLength)),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return undefined;
  }
  const split = text.indexOf('.');
  const startedAt = Number(text.slice(0, split));
  if (now - startedAt > sessionLifetime) return undefined;
  return { id: text.slice(split + 1), startedAt };
}
