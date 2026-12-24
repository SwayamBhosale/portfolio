import { parseContent, type SiteContent } from './content';
import { chooseSource, readSource } from './sources';

export type { ProjectWithDetails, SiteContent } from './content';
export type * from './schema';

export async function loadContent(setting: string | undefined): Promise<SiteContent> {
  const source = chooseSource(setting);
  return parseContent(await readSource(source), source);
}

let content: Promise<SiteContent> | undefined;

/** The content for this build. It is read once, however many pages ask for it. */
export function getContent(): Promise<SiteContent> {
  content ??= loadContent(import.meta.env['CONTENT_SOURCE']);
  return content;
}
