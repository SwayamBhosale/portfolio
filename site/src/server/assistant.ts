import { randomUUID } from 'node:crypto';
import { z } from 'astro/zod';
import { questionLimit } from '../lib/assistant';
import { isOn } from '../lib/features';
import { readConnection, request, signIn, type Environment } from '../salesforce/client';
import { answer, logFailure, readInput } from './endpoint';
import { seal, unseal, type Session } from './session';

/** Passes questions to the Agentforce agent. The token and the session ID stay on the server. */

const agentApi = 'https://api.salesforce.com/einstein/ai-agent/v1';
const signInTimeout = 8_000;
/** An answer usually takes some seconds. The function itself is stopped after 60. */
const agentTimeout = 45_000;
const bodyLimit = 4_000;

const referenceSchema = z.string().min(1).max(1_000);
const startSchema = z.strictObject({});
const messageSchema = z.strictObject({
  session: referenceSchema,
  text: z.string().trim().min(1).max(questionLimit),
});
const endSchema = z.strictObject({ session: referenceSchema });

const startedSchema = z.object({ sessionId: z.string().min(1) });
const repliedSchema = z.object({
  messages: z.array(z.object({ type: z.string(), message: z.string().optional() })),
});
const problemSchema = z.object({ error: z.string(), requestId: z.string().optional() });

interface AgentCall {
  step: string;
  method: 'POST' | 'DELETE';
  path: string;
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
}

async function callAgent(
  env: Environment,
  send: typeof fetch,
  makeCall: (domain: string) => AgentCall,
): Promise<{ status: number; body: unknown }> {
  const connection = readConnection(env, 'AGENT_CLIENT_ID', 'AGENT_CLIENT_SECRET');
  const { step, method, path, headers, body } = makeCall(connection.domain);
  const token = await signIn(send, connection, signInTimeout);
  return request(send, {
    step,
    url: `${agentApi}${path}`,
    init: {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...headers,
      },
      ...(body && { body: JSON.stringify(body) }),
    },
    timeout: agentTimeout,
  });
}

/** The message of Salesforce is left out, because it can repeat a question. */
function describeProblem(step: string, status: number, body: unknown): Error {
  const problem = problemSchema.safeParse(body).data;
  const details = [problem?.error, problem?.requestId].filter(Boolean).join(', ');
  return new Error(`${step} failed: ${status}${details && `, ${details}`}.`);
}

export async function handleStart(
  incoming: Request,
  env: Environment,
  send: typeof fetch = fetch,
): Promise<Response> {
  if (!isOn(env, 'AGENT_ENABLED')) return answer(503, { error: 'unavailable' });
  const result = await readInput(incoming, startSchema, bodyLimit);
  if ('refusal' in result) return result.refusal;

  try {
    const agentId = env['AGENT_ID']?.trim();
    if (!agentId) throw new Error('AGENT_ID is not set.');
    // Checked before a session is started that nobody could use.
    seal({ id: '', startedAt: 0 }, env['AGENT_SESSION_SECRET']);

    const step = 'Starting a session';
    const { status, body } = await callAgent(env, send, (domain) => ({
      step,
      method: 'POST',
      path: `/agents/${encodeURIComponent(agentId)}/sessions`,
      body: {
        externalSessionKey: randomUUID(),
        instanceConfig: { endpoint: `https://${domain}` },
        streamingCapabilities: { chunkTypes: ['Text'] },
        // The agent runs as its own user, who can read the public facts and nothing else.
        bypassUser: true,
      },
    }));
    const started = startedSchema.safeParse(body);
    if (status !== 200 || !started.success) throw describeProblem(step, status, body);
    const session: Session = { id: started.data.sessionId, startedAt: Date.now() };
    return answer(200, { session: seal(session, env['AGENT_SESSION_SECRET']) });
  } catch (error) {
    logFailure('Assistant', error);
    return answer(502, { error: 'unavailable' });
  }
}

export async function handleMessage(
  incoming: Request,
  env: Environment,
  send: typeof fetch = fetch,
): Promise<Response> {
  if (!isOn(env, 'AGENT_ENABLED')) return answer(503, { error: 'unavailable' });
  const result = await readInput(incoming, messageSchema, bodyLimit);
  if ('refusal' in result) return result.refusal;

  try {
    const session = unseal(result.input.session, env['AGENT_SESSION_SECRET']);
    if (!session) return answer(410, { error: 'expired' });

    const step = 'Asking the agent';
    const { status, body } = await callAgent(env, send, () => ({
      step,
      method: 'POST',
      path: `/sessions/${encodeURIComponent(session.id)}/messages`,
      body: {
        message: {
          type: 'Text',
          // It has to grow with every message, and the time since the start does.
          sequenceId: Math.max(1, Date.now() - session.startedAt),
          text: result.input.text,
        },
      },
    }));
    // Salesforce can end a session before its reference is too old.
    if (status === 404) return answer(410, { error: 'expired' });
    const replied = repliedSchema.safeParse(body);
    if (status !== 200 || !replied.success) throw describeProblem(step, status, body);
    const reply = replied.data.messages
      .filter(({ type }) => type === 'Inform')
      .map(({ message }) => message?.trim())
      .filter(Boolean)
      .join('\n\n');
    if (!reply) throw new Error(`${step} failed: the answer has no text.`);
    return answer(200, { reply });
  } catch (error) {
    logFailure('Assistant', error);
    return answer(502, { error: 'unavailable' });
  }
}

/** The page is already gone when this is called, so the answer is the same in every case. */
export async function handleEnd(
  incoming: Request,
  env: Environment,
  send: typeof fetch = fetch,
): Promise<Response> {
  if (!isOn(env, 'AGENT_ENABLED')) return answer(503, { error: 'unavailable' });
  const result = await readInput(incoming, endSchema, bodyLimit);
  if ('refusal' in result) return result.refusal;

  try {
    const session = unseal(result.input.session, env['AGENT_SESSION_SECRET']);
    if (session) {
      await callAgent(env, send, () => ({
        step: 'Ending a session',
        method: 'DELETE',
        path: `/sessions/${encodeURIComponent(session.id)}`,
        headers: { 'x-session-end-reason': 'UserRequest' },
      }));
    }
  } catch (error) {
    // Salesforce ends a forgotten session by itself.
    logFailure('Assistant', error);
  }
  return answer(200, { ended: true });
}
