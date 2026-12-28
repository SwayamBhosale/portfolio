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
import { parseContent } from '../src/content-source/content.ts';
import { readFromSalesforce } from '../src/content-source/salesforce.ts';

const file = fileURLToPath(new URL('../content/portfolio.json', import.meta.url));
const document = await readFromSalesforce(process.env);
// Checked first, so a broken document never replaces a good backup.
parseContent(document, 'salesforce');
const options = await resolveConfig(file);
await writeFile(file, await format(JSON.stringify(document), { ...options, filepath: file }));
console.log('Saved content/portfolio.json. Look at the changes with git diff before you commit.');
