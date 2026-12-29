import { z } from 'astro/zod';
import { contactLimits, trapField } from '../lib/contact';
import { isOn } from '../lib/features';
import { readConnection, request, signIn, type Environment } from '../salesforce/client';
import { answer, logFailure, readInput } from './endpoint';

const eventPath = '/services/data/v68.0/sobjects/Portfolio_Contact__e';
const timeout = 8_000;
/** The longest message allowed, when every character takes four bytes, with room for the rest. */
const bodyLimit = 12_000;

/** One line without control characters, because these end up in the subject and head of an email. */
const line = (length: number) =>
  z
    .string()
    .trim()
    .max(length)
    .regex(/^\P{Cc}*$/u);

const contactSchema = z.strictObject({
  name: line(contactLimits.name).min(1),
  email: line(contactLimits.email).pipe(z.email()),
  company: line(contactLimits.company).optional(),
  message: z.string().trim().min(1).max(contactLimits.message),
  [trapField]: z.string().max(200).optional(),
});

/** Salesforce describes a problem with a code, and its message can repeat what was sent. */
const problemSchema = z.array(z.object({ errorCode: z.string() })).min(1);

async function publish(
  { name, email, company, message }: z.output<typeof contactSchema>,
  env: Environment,
  send: typeof fetch,
): Promise<void> {
  const connection = readConnection(env, 'SALESFORCE_CLIENT_ID', 'SALESFORCE_CLIENT_SECRET');
  const token = await signIn(send, connection, timeout);
  const { status, body } = await request(send, {
    step: 'Publishing the contact event',
    url: `https://${connection.domain}${eventPath}`,
    init: {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Sender_Name__c: name,
        Sender_Email__c: email,
        Company__c: company || undefined,
        Message__c: message,
      }),
    },
    timeout,
  });
  if (status !== 201) {
    const code = problemSchema.safeParse(body).data?.[0]?.errorCode ?? 'no code';
    throw new Error(
      `Publishing the contact event failed: ${status}, ${code}. Check that the integration user has the permission set "Portfolio Contact Send".`,
    );
  }
}

/** Passes a contact message to Salesforce. It is not tried again, so it never arrives twice. */
export async function handleContact(
  incoming: Request,
  env: Environment,
  send: typeof fetch = fetch,
): Promise<Response> {
  if (!isOn(env, 'CONTACT_ENABLED')) return answer(503, { error: 'unavailable' });
  const result = await readInput(incoming, contactSchema, bodyLimit);
  if ('refusal' in result) return result.refusal;
  // The sender believes it worked, so it has no reason to try another way.
  if (result.input[trapField]) return answer(200, { sent: true });

  try {
    await publish(result.input, env, send);
    return answer(200, { sent: true });
  } catch (error) {
    logFailure('Contact', error);
    return answer(502, { error: 'unavailable' });
  }
}
