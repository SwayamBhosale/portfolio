/** The rules of the contact form. The browser and the endpoint share them. */
export const contactLimits = { name: 100, email: 254, company: 100, message: 2000 } as const;

export type ContactField = keyof typeof contactLimits;

/**
 * A field that people never see. Programs that fill in every field give themselves away. The name
 * is not one that a browser fills in by itself, or real messages would be lost.
 */
export const trapField = 'subject';
