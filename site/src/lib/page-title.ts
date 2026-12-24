import type { Candidate } from '../content-source';

/** The home page uses the full title from the content. Other pages put their own name first. */
export function pageTitle(candidate: Pick<Candidate, 'name' | 'pageTitle'>, page?: string): string {
  return page ? `${page} | ${candidate.name}` : candidate.pageTitle;
}
