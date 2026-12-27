import type { SiteContent } from '../content-source';
import { profileLinks } from './profiles';

/** Facts about the person in the form that search engines read (https://schema.org/Person). */
export function personData(
  { candidate, experience, credentials, strengths }: SiteContent,
  site: URL,
): Record<string, unknown> {
  const employer = experience.find(({ type, isCurrent }) => type === 'Work' && isCurrent);

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: candidate.name,
    jobTitle: candidate.role,
    description: candidate.intro,
    url: site.href,
    // The part in brackets is the time zone, which is not a place.
    homeLocation: { '@type': 'Place', name: candidate.location.replace(/\s*\(.*\)$/, '') },
    sameAs: profileLinks(candidate).map(({ href }) => href),
    knowsAbout: strengths.map(({ name }) => name),
    ...(employer && { worksFor: { '@type': 'Organization', name: employer.organisation } }),
    hasCredential: credentials
      .filter(({ type }) => type === 'Certification')
      .map(({ name }) => ({ '@type': 'EducationalOccupationalCredential', name })),
  };
}

/** A "<" in the content could otherwise end the script element early. */
export const toScriptJson = (data: unknown): string =>
  JSON.stringify(data).replaceAll('<', String.raw`\u003c`);
