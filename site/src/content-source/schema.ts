import { z } from 'astro/zod';
import { badgeKeys } from '../lib/badge-keys.ts';
import { stepKeys } from '../lib/steps.ts';

/**
 * The shape of the content document. Each object matches one Salesforce object, and
 * docs/content-model.md lists the fields. Every source must return this shape.
 */

/** Unfinished content: empty, SKIP, [FILL: ...], [YOUR ...] or text that is only a [note]. */
function isUnfinished(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'string') return false;
  const text = value.trim();
  return text === '' || text === 'SKIP' || /^\[[^\]]*\]$|\[(FILL|YOUR|TODO|TBD)\b/i.test(text);
}

const text = z
  .string()
  .trim()
  .refine((value) => !isUnfinished(value), 'needs real content, not a placeholder');

/** An unfinished optional field counts as missing, so its part of the page is hidden. */
function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (isUnfinished(value) ? undefined : value), schema.optional());
}

/** Unfinished entries are left out of a list. A missing list is empty. */
const textList = z.preprocess(
  (value) => (Array.isArray(value) ? value.filter((entry) => !isUnfinished(entry)) : (value ?? [])),
  z.array(text),
);

/** Only https, so that content can never put a script address in a link. */
const link = z.url({ protocol: /^https$/ });

/** A year, a month or a day. The page shows only the precision that is known. */
const partialDate = z
  .string()
  .regex(
    /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/,
    'must be YYYY, YYYY-MM or YYYY-MM-DD',
  );

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lowercase words joined by hyphens');

const count = z.number().int().nonnegative();

/** Hidden records stay in the document but never reach a page. */
const showOnSite = z.boolean().default(true);

// Unknown fields are errors. Otherwise a misspelt optional field would quietly hide content.
const candidate = z.strictObject({
  name: text,
  role: text,
  tagline: text,
  pageTitle: text,
  pageDescription: optional(text),
  headline: text,
  intro: text,
  lookingFor: optional(text),
  location: text,
  experience: optional(text),
  email: z.email(),
  linkedinUrl: optional(link),
  githubUrl: optional(link),
  trailblazerUrl: optional(link),
  resumeUrl: optional(z.string().regex(/^\/[\w-]+\.pdf$/, 'must be a PDF in the public folder')),
  aboutHeading: text,
  about: textList,
  personalDetail: optional(text),
  contactHeading: text,
  contactText: text,
  badges: count,
  points: count,
  superbadges: count,
  trails: count,
  rank: optional(text),
  statsDate: z.iso.date(),
});

const experience = z
  .strictObject({
    type: z.enum(['Work', 'Education']),
    title: text,
    organisation: text,
    startDate: optional(partialDate),
    endDate: optional(partialDate),
    isCurrent: z.boolean().default(false),
    highlights: textList,
    showOnSite,
  })
  .refine((entry) => !(entry.isCurrent && entry.endDate), {
    path: ['endDate'],
    message: 'must be empty for a current entry',
  });

const credential = z.strictObject({
  name: text,
  type: z.enum(['Certification', 'Superbadge', 'Status']),
  issuedDate: optional(partialDate),
  verifyUrl: optional(link),
  imageKey: optional(z.enum(badgeKeys)),
  showOnSite,
});

const skill = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('Strength'),
    name: text,
    description: text,
    iconKey: z.enum(['plug', 'code', 'flow', 'chat']),
    showOnSite,
  }),
  z.strictObject({
    type: z.literal('Tools'),
    name: text,
    tools: textList.refine((tools) => tools.length > 0, 'needs at least one tool'),
    showOnSite,
  }),
]);

const project = z.strictObject({
  slug,
  title: text,
  summary: text,
  imageKey: z.enum(['ticket', 'form', 'signup', 'site']),
  domain: optional(text),
  role: optional(text),
  team: optional(text),
  timeline: optional(text),
  tools: textList,
  demoUrl: optional(link),
  repositoryUrl: optional(link),
  problemSummary: optional(text),
  result: optional(text),
  situation: optional(text),
  audience: optional(text),
  impact: optional(text),
  challenge: optional(text),
  failureHandling: optional(text),
  testing: optional(text),
  resultBefore: optional(text),
  resultAfter: optional(text),
  resultMeasure: optional(text),
  limitation: optional(text),
  lessonLearned: optional(text),
  lessonDifferently: optional(text),
  lessonNext: optional(text),
  showOnSite,
});

const decision = z.strictObject({
  project: slug,
  question: text,
  options: z.array(z.strictObject({ name: text, forAndAgainst: optional(text) })).default([]),
  choice: text,
  reason: text,
  cost: optional(text),
  effect: optional(text),
  showOnSite,
});

/** Items that show a picture. The two halves of a comparison are separate items. */
const pictureTypes: readonly string[] = ['Screen', 'Before screen', 'After screen'];

const projectItem = z
  .strictObject({
    project: slug,
    type: z.enum([
      'Goal',
      'My work',
      "Others' work",
      'Step',
      'Detail',
      'Before screen',
      'After screen',
      'Screen',
      'Delivered',
    ]),
    text,
    imageKey: optional(slug),
    caption: optional(text),
    showOnSite,
  })
  .refine((item) => !pictureTypes.includes(item.type) || item.imageKey, {
    path: ['imageKey'],
    message: 'is needed for a screen',
  })
  .refine((item) => item.type !== 'Detail' || item.caption, {
    path: ['caption'],
    message: 'is needed for a detail, because the text is only its heading',
  })
  .refine(
    ({ type, imageKey }) =>
      type !== 'Step' || !imageKey || (stepKeys as readonly string[]).includes(imageKey),
    { path: ['imageKey'], message: `must be one of these for a step: ${stepKeys.join(', ')}` },
  );

export const contentSchema = z
  .strictObject({
    candidate,
    experience: z.array(experience),
    credentials: z.array(credential),
    skills: z.array(skill),
    projects: z.array(project),
    decisions: z.array(decision),
    projectItems: z.array(projectItem),
  })
  .superRefine((content, context) => {
    const slugs = new Set<string>();
    content.projects.forEach((entry, index) => {
      if (slugs.has(entry.slug)) {
        context.addIssue({
          code: 'custom',
          path: ['projects', index, 'slug'],
          message: `"${entry.slug}" is already used by another project`,
        });
      }
      slugs.add(entry.slug);
    });
    for (const list of ['decisions', 'projectItems'] as const) {
      content[list].forEach((entry, index) => {
        if (slugs.has(entry.project)) return;
        context.addIssue({
          code: 'custom',
          path: [list, index, 'project'],
          message: `"${entry.project}" is not the slug of a project`,
        });
      });
    }
    for (const project of slugs) {
      const count = (type: ProjectItem['type']) =>
        content.projectItems.filter(
          (item) => item.showOnSite && item.project === project && item.type === type,
        ).length;
      const before = count('Before screen');
      if (before <= 1 && before === count('After screen')) continue;
      context.addIssue({
        code: 'custom',
        path: ['projectItems'],
        message: `"${project}" needs exactly one "Before screen" and one "After screen", or neither`,
      });
    }
  });

export type ContentDocument = z.infer<typeof contentSchema>;
export type Candidate = z.infer<typeof candidate>;
export type Experience = z.infer<typeof experience>;
export type Credential = z.infer<typeof credential>;
export type Skill = z.infer<typeof skill>;
export type Project = z.infer<typeof project>;
export type Decision = z.infer<typeof decision>;
export type ProjectItem = z.infer<typeof projectItem>;
