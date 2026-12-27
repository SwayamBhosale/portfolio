import type { ProjectItem, ProjectWithDetails } from '../content-source';
import type { Section } from './navigation';

const tones = ['pale', 'navy', 'sky'] as const;

export type ProjectTone = (typeof tones)[number];

/** The colour of a project's card and page. The colours repeat after the third project. */
export const projectTone = (index: number): ProjectTone => tones[index % tones.length] ?? 'pale';

export const projectPath = (slug: string): string => `/projects/${slug}`;

/** Joins a card to the top of its page while the browser moves from one to the other. */
export const projectTransition = (slug: string): string =>
  `view-transition-name: project-${slug}; view-transition-class: project-colour`;

/** The items of one kind, in page order. */
export const itemsOf = (
  { items }: Pick<ProjectWithDetails, 'items'>,
  ...types: ProjectItem['type'][]
): ProjectItem[] => items.filter(({ type }) => types.includes(type));

/** The sections of a project page that have real content. The others are left out completely. */
export function projectSections(project: ProjectWithDetails): Section[] {
  const has = (...types: ProjectItem['type'][]) => itemsOf(project, ...types).length > 0;

  const sections = [
    // What was built is already at the top of the page, so alone it is no reason for a section.
    { id: 'short', label: 'In short', filled: project.problemSummary || project.result },
    {
      id: 'problem',
      label: 'The problem',
      filled:
        project.situation || project.audience || project.impact || project.challenge || has('Goal'),
    },
    { id: 'part', label: 'My part', filled: has('My work', "Others' work") },
    { id: 'decisions', label: 'Decisions', filled: project.decisions.length > 0 },
    {
      id: 'how',
      label: 'How it works',
      filled: project.failureHandling || project.testing || has('Step', 'Detail'),
    },
    { id: 'screens', label: 'Screens', filled: has('Screen', 'Before screen') },
    {
      id: 'results',
      label: 'Results',
      filled:
        (project.resultBefore && project.resultAfter) || project.limitation || has('Delivered'),
    },
    {
      id: 'learned',
      label: 'What I learned',
      filled: project.lessonLearned || project.lessonDifferently || project.lessonNext,
    },
  ];
  return sections.flatMap(({ id, label, filled }) => (filled ? [{ id, label }] : []));
}

/**
 * The projects before and after this one. The list is a circle, so the last project leads back to
 * the first. With two projects both would be the same, so only the next one is given.
 */
export function neighbours<T>(projects: readonly T[], index: number): { next?: T; previous?: T } {
  const at = (place: number) => projects.at(place % projects.length);
  const next = projects.length > 1 ? at(index + 1) : undefined;
  const previous = projects.length > 2 ? at(index - 1) : undefined;
  return { ...(next && { next }), ...(previous && { previous }) };
}
