/**
 * Saves the content in Salesforce to content/portfolio.json, as a backup and for local work.
 *
 *   npm run content:pull
 *
 * It needs the SALESFORCE_ settings in .env. Hidden records are not part of the content API, so
 * drafts never reach the repository.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { z } from 'astro/zod';
import { readFromSalesforce } from '../src/content-source/salesforce.ts';
import { contentSchema } from '../src/content-source/schema.ts';

const file = fileURLToPath(new URL('../content/portfolio.json', import.meta.url));
const document = await readFromSalesforce(process.env);
// Checked first, so a broken document never replaces a good backup.
const checked = contentSchema.safeParse(document);
if (!checked.success) {
  throw new Error(`The content in Salesforce is not valid:\n${z.prettifyError(checked.error)}`);
}

/** Salesforce sends fields in any order. The order of the schema keeps git diff short. */
function inOrderOf(model: unknown, value: unknown): unknown {
  if (Array.isArray(model) && Array.isArray(value)) {
    return value.map((entry, index) => inOrderOf(model[index], entry));
  }
  if (typeof model !== 'object' || model === null || typeof value !== 'object' || value === null) {
    return value;
  }
  const fields = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(model)
      .filter(([name]) => name in fields)
      .map(([name, part]) => [name, inOrderOf(part, fields[name])]),
  );
}

const options = await resolveConfig(file);
await writeFile(
  file,
  await format(JSON.stringify(inOrderOf(checked.data, document), null, 2), {
    ...options,
    filepath: file,
  }),
);
console.log('Saved content/portfolio.json. Look at the changes with git diff before you commit.');
