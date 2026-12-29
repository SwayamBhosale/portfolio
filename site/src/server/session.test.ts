import { describe, expect, it } from 'vitest';
import { seal, sessionLifetime, unseal } from './session';

const secret = 'a-secret-that-is-long-enough-for-this';
const session = { id: '57f1-the-session-id', startedAt: 1_000_000 };
const now = session.startedAt + 1000;

describe('a session reference', () => {
  it('gives the server its session back', () => {
    expect(unseal(seal(session, secret), secret, now)).toEqual(session);
  });

  it('does not show the session ID, and is different every time', () => {
    const reference = seal(session, secret);
    expect(Buffer.from(reference, 'base64url').toString('latin1')).not.toContain('session-id');
    expect(reference).not.toBe(seal(session, secret));
    expect(reference).toMatch(/^[\w-]+$/);
  });

  it('works only for a limited time', () => {
    const reference = seal(session, secret);
    expect(unseal(reference, secret, session.startedAt + sessionLifetime)).toBeDefined();
    expect(unseal(reference, secret, session.startedAt + sessionLifetime + 1)).toBeUndefined();
  });

  it('is refused after any change', () => {
    const bytes = Buffer.from(seal(session, secret), 'base64url');
    for (let index = 0; index < bytes.length; index += 1) {
      const changed = Buffer.from(bytes);
      changed[index] = (changed[index] ?? 0) ^ 1;
      expect(unseal(changed.toString('base64url'), secret, now), `byte ${index}`).toBeUndefined();
    }
  });

  it.each(['', 'abc', 'x'.repeat(200), '57f1-the-session-id'])('is not %j', (reference) => {
    expect(unseal(reference, secret, now)).toBeUndefined();
  });

  it('is refused when it was made with another secret', () => {
    expect(unseal(seal(session, `${secret}-old`), secret, now)).toBeUndefined();
  });

  it.each([undefined, '', 'short'])('needs a real secret, not %j', (weak) => {
    expect(() => seal(session, weak)).toThrow('AGENT_SESSION_SECRET');
    expect(() => unseal('abc', weak)).toThrow('AGENT_SESSION_SECRET');
  });
});
