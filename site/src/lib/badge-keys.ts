/** The badge images in src/assets/badges. Kept apart from the images, so that scripts can read it. */
export const badgeKeys = [
  'certified-agentforce-specialist',
  'prompt-builder-templates',
  'agentforce-service',
  'advanced-flow-for-agentforce',
] as const;

export type BadgeKey = (typeof badgeKeys)[number];
