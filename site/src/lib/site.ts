export const site = {
  name: 'Swayam Bhosale',
  role: 'Salesforce Developer',
  title: 'Swayam Bhosale, Salesforce and Agentforce Developer',
} as const;

/** The home page uses the full site title. Other pages put their own name first. */
export function pageTitle(page?: string): string {
  return page ? `${page} | ${site.name}` : site.title;
}
