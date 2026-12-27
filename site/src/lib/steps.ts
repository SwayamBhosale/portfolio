/** The drawings a step in "How it works" can have. */
export const stepKeys = ['website', 'check', 'salesforce', 'document'] as const;

export type StepKey = (typeof stepKeys)[number];

export const isStepKey = (key: string | undefined): key is StepKey =>
  (stepKeys as readonly (string | undefined)[]).includes(key);
