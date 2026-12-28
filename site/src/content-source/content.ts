import { z } from 'astro/zod';
import {
  contentSchema,
  type Candidate,
  type Credential,
  type Decision,
  type Experience,
  type Project,
  type ProjectItem,
  type Skill,
} from './schema.ts';

export interface ProjectWithDetails extends Project {
  decisions: Decision[];
  items: ProjectItem[];
}

/** What pages work with: only visible records, with the details of each project inside it. */
export interface SiteContent {
  candidate: Candidate;
  experience: Experience[];
  credentials: Credential[];
  strengths: Extract<Skill, { type: 'Strength' }>[];
  tools: Extract<Skill, { type: 'Tools' }>[];
  projects: ProjectWithDetails[];
}

const visible = <T extends { showOnSite: boolean }>(records: T[]) =>
  records.filter((record) => record.showOnSite);

/** Checks a raw document from any source and prepares it for the pages. */
export function parseContent(raw: unknown, sourceName: string): SiteContent {
  const result = contentSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(
      `The content from the "${sourceName}" source is not valid:\n${z.prettifyError(result.error)}`,
    );
  }

  const document = result.data;
  const skills = visible(document.skills);
  const decisions = visible(document.decisions);
  const items = visible(document.projectItems);

  return {
    candidate: document.candidate,
    experience: visible(document.experience),
    credentials: visible(document.credentials),
    strengths: skills.filter((skill) => skill.type === 'Strength'),
    tools: skills.filter((skill) => skill.type === 'Tools'),
    projects: visible(document.projects).map((project) => ({
      ...project,
      decisions: decisions.filter((decision) => decision.project === project.slug),
      items: items.filter((item) => item.project === project.slug),
    })),
  };
}
