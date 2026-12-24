import { describe, expect, it } from 'vitest';
import { loadContent } from '.';
import { chooseSource } from './sources';

describe('CONTENT_SOURCE', () => {
  it.each([undefined, '', 'local'])('reads the local file when it is %j', async (setting) => {
    await expect(loadContent(setting)).resolves.toHaveProperty('candidate.name', 'Swayam Bhosale');
  });

  it('says that the Salesforce source is not built yet', async () => {
    await expect(loadContent('salesforce')).rejects.toThrow('not built yet');
  });

  it.each(['Salesforce', 'loca', 'toString'])('rejects the unknown name %s', (setting) => {
    expect(() => chooseSource(setting)).toThrow('must be one of: local, salesforce');
  });
});
