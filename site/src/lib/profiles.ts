import type { Candidate } from '../content-source';

/** Links to the profiles that have an address. */
export function profileLinks({
  linkedinUrl,
  githubUrl,
  trailblazerUrl,
}: Pick<Candidate, 'linkedinUrl' | 'githubUrl' | 'trailblazerUrl'>) {
  return [
    { label: 'LinkedIn', href: linkedinUrl },
    { label: 'GitHub', href: githubUrl },
    { label: 'Trailblazer profile', href: trailblazerUrl },
  ].flatMap(({ label, href }) => (href ? [{ label, href }] : []));
}
