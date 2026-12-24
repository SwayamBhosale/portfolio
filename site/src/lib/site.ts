export interface Person {
  name: string;
  /** A few words that follow the name in the header. */
  tagline: string;
  location: string;
  /** Hidden everywhere until the file is ready to publish. */
  resumeUrl?: string | undefined;
  linkedinUrl?: string | undefined;
  githubUrl?: string | undefined;
  trailblazerUrl?: string | undefined;
}

export const site = {
  name: 'Swayam Bhosale',
  role: 'Salesforce Developer',
  tagline: 'Salesforce and Agentforce Developer',
  title: 'Swayam Bhosale, Salesforce and Agentforce Developer',
  location: 'Nashik, India (IST, UTC+5:30)',
  linkedinUrl: 'https://www.linkedin.com/in/swayambhosale/',
  githubUrl: 'https://github.com/SwayamBhosale',
  trailblazerUrl: 'https://www.salesforce.com/trailblazer/swayambhosale',
} as const;

/** The home page uses the full site title. Other pages put their own name first. */
export function pageTitle(page?: string): string {
  return page ? `${page} | ${site.name}` : site.title;
}
