import { expect, it } from 'vitest';
import { loadContent } from '../content-source';
import { personData, toScriptJson } from './structured-data';

it('describes the person with facts from the content', async () => {
  const content = await loadContent({ CONTENT_SOURCE: 'local' });
  const data = personData(content, new URL('https://example.com'));

  expect(data).toMatchObject({
    '@type': 'Person',
    name: content.candidate.name,
    url: 'https://example.com/',
    homeLocation: { name: 'Nashik, India' },
    worksFor: { name: 'Skillminds LLP' },
    hasCredential: [{ name: 'Certified Agentforce Specialist' }],
  });
  expect(data['sameAs']).toContain(content.candidate.linkedinUrl);
});

it('leaves out the employer when there is no current job', async () => {
  const content = await loadContent({ CONTENT_SOURCE: 'local' });
  expect(
    personData({ ...content, experience: [] }, new URL('https://example.com')),
  ).not.toHaveProperty('worksFor');
});

it('cannot end the script element early', () => {
  const json = toScriptJson({ text: '</script><script>' });
  expect(json).not.toContain('<');
  expect(JSON.parse(json)).toEqual({ text: '</script><script>' });
});
