import type { Environment } from '../salesforce/client';

/**
 * The parts that need Salesforce while a visitor is on the site. Each is off until its setting is
 * "true", and the site is complete without it. A change needs a new deployment, because the pages
 * are built with it.
 */
export type FeatureSwitch = 'CONTACT_ENABLED' | 'AGENT_ENABLED';

export function isOn(env: Environment, name: FeatureSwitch): boolean {
  const setting = env[name]?.trim() || 'false';
  // A misspelt setting would otherwise turn a feature off without anyone noticing.
  if (setting !== 'true' && setting !== 'false') {
    throw new Error(`${name} is "${setting}", but it must be true or false.`);
  }
  return setting === 'true';
}
