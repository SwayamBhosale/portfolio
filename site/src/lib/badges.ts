import type { ImageMetadata } from 'astro';
import advancedFlow from '../assets/badges/advanced-flow-for-agentforce.png';
import agentforceService from '../assets/badges/agentforce-service.png';
import agentforceSpecialist from '../assets/badges/certified-agentforce-specialist.png';
import promptBuilder from '../assets/badges/prompt-builder-templates.png';

export const badgeKeys = [
  'certified-agentforce-specialist',
  'prompt-builder-templates',
  'agentforce-service',
  'advanced-flow-for-agentforce',
] as const;

export type BadgeKey = (typeof badgeKeys)[number];

/** Salesforce artwork. Its rules allow a badge to be shown only unaltered and only once earned. */
export const badgeImages: Record<BadgeKey, ImageMetadata> = {
  'certified-agentforce-specialist': agentforceSpecialist,
  'prompt-builder-templates': promptBuilder,
  'agentforce-service': agentforceService,
  'advanced-flow-for-agentforce': advancedFlow,
};

/** Must appear on every page that shows a badge. */
export const badgeNotice =
  'Salesforce, Trailhead and Agentforce are trademarks of Salesforce, Inc. The credential badges are a copyright of Salesforce, Inc. This site is not affiliated with or endorsed by Salesforce.';
