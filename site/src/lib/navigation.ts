export interface Section {
  id: string;
  label: string;
}

/** The home page sections, in page order. The ids are also the link targets. */
export const homeSections: readonly Section[] = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'skills', label: 'Skills' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

/**
 * The section being read: the last one whose top has passed the marker line. A short last
 * section can never reach the line, so the end of the page always counts as the last section.
 */
export function currentSection(
  sections: readonly { id: string; top: number }[],
  markerLine: number,
  atEnd: boolean,
): string | undefined {
  if (atEnd) return sections.at(-1)?.id;
  return sections.findLast(({ top }) => top < markerLine)?.id;
}
