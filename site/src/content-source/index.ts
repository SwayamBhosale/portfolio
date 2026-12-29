import { parseContent, type SiteContent } from './content';
import type { Environment } from '../salesforce/client';
import { chooseSource, readSource } from './sources';

export type { ProjectWithDetails, SiteContent } from './content';
export type * from './schema';

export async function loadContent(env: Environment): Promise<SiteContent> {
  const source = chooseSource(env);
  const content = parseContent(await readSource(source, env), source);
  console.log(`Content: read from "${source}", ${content.projects.length} projects.`);
  return content;
}

let content: Promise<SiteContent> | undefined;

/** The content for this build. It is read once, however many pages ask for it. */
export function getContent(): Promise<SiteContent> {
  // Not import.meta.env, because Astro would write the values into the built code.
  content ??= loadContent(process.env);
  return content;
}
