/** Each source returns the raw content document. The caller checks it against the schema. */
const sources = {
  local: async (): Promise<unknown> => (await import('../../content/portfolio.json')).default,
  salesforce: (): Promise<unknown> =>
    Promise.reject(
      new Error('The Salesforce content source is not built yet. Set CONTENT_SOURCE=local.'),
    ),
};

export type SourceName = keyof typeof sources;

const isSourceName = (name: string): name is SourceName => Object.hasOwn(sources, name);

/** An empty setting means local. A misspelt one is an error, never a silent fallback. */
export function chooseSource(setting: string | undefined): SourceName {
  const name = setting?.trim() || 'local';
  if (isSourceName(name)) return name;
  throw new Error(
    `CONTENT_SOURCE is "${name}", but it must be one of: ${Object.keys(sources).join(', ')}.`,
  );
}

export const readSource = (name: SourceName): Promise<unknown> => sources[name]();
