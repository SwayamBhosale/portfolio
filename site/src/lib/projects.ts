const tones = ['pale', 'navy', 'sky'] as const;

export type ProjectTone = (typeof tones)[number];

/** The colour of a project's card and page. The colours repeat after the third project. */
export const projectTone = (index: number): ProjectTone => tones[index % tones.length] ?? 'pale';

export const projectPath = (slug: string): string => `/projects/${slug}`;
