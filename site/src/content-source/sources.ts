import type { Environment } from '../salesforce/client.ts';
import { readFromSalesforce } from './salesforce.ts';

/** Each source returns the raw content document. The caller checks it against the schema. */
const sources = {
  local: async (): Promise<unknown> => (await import('../../content/portfolio.json')).default,
  salesforce: (env: Environment): Promise<unknown> => readFromSalesforce(env),
};

export type SourceName = keyof typeof sources;

const isSourceName = (name: string): name is SourceName => Object.hasOwn(sources, name);

/**
 * An empty setting means local, and a misspelt one is an error. The live site must name Salesforce
 * itself, because a lost setting would otherwise publish the backup file without anyone noticing.
 */
export function chooseSource(env: Environment): SourceName {
  const name = env['CONTENT_SOURCE']?.trim() || 'local';
  if (!isSourceName(name)) {
    throw new Error(
      `CONTENT_SOURCE is "${name}", but it must be one of: ${Object.keys(sources).join(', ')}.`,
    );
  }
  if (env['VERCEL_ENV'] === 'production' && name !== 'salesforce') {
    throw new Error(
      `CONTENT_SOURCE is "${name}", but a production build must use salesforce. The local file is only a backup.`,
    );
  }
  return name;
}

export const readSource = (name: SourceName, env: Environment): Promise<unknown> =>
  sources[name](env);
