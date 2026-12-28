import { describe, expect, it } from 'vitest';
import { loadContent } from '.';
import { chooseSource } from './sources';

describe('CONTENT_SOURCE', () => {
  it.each([undefined, '', 'local'])('reads the local file when it is %j', async (setting) => {
    await expect(loadContent({ CONTENT_SOURCE: setting })).resolves.toHaveProperty(
      'candidate.name',
      'Swayam Bhosale',
    );
  });

  it('uses Salesforce only when it is asked to', () => {
    expect(chooseSource({ CONTENT_SOURCE: 'salesforce' })).toBe('salesforce');
  });

  it.each(['Salesforce', 'loca', 'toString'])('rejects the unknown name %s', (setting) => {
    expect(() => chooseSource({ CONTENT_SOURCE: setting })).toThrow(
      'must be one of: local, salesforce',
    );
  });
});
