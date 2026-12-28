/**
 * Loads content/portfolio.json into the Salesforce org. It can run any number of times.
 *
 *   npm run content:import               shows what would change
 *   npm run content:import -- --apply    changes it
 *
 * It signs in through the Salesforce CLI and works only with the org that has the alias "portfolio".
 * Salesforce is where content is edited, so an import replaces newer edits with what the file says.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'astro/zod';
import {
  planImport,
  toObjects,
  type ExistingRecord,
  type Plan,
  type SalesforceRecord,
} from '../src/content-source/import-plan.ts';
import { contentSchema } from '../src/content-source/schema.ts';

const org = 'portfolio';
const apiVersion = '68.0';
const run = promisify(execFile);

async function sf(...args: string[]): Promise<string> {
  const { stdout } = await run('sf', [...args, '--target-org', org], {
    maxBuffer: 10_000_000,
    env: { ...process.env, SF_SKIP_NEW_VERSION_CHECK: 'true' },
  });
  return stdout;
}

const text = await readFile(new URL('../content/portfolio.json', import.meta.url), 'utf8');
const checked = contentSchema.safeParse(JSON.parse(text));
if (!checked.success) {
  throw new Error(`content/portfolio.json is not valid:\n${z.prettifyError(checked.error)}`);
}

const orgSchema = z.object({ result: z.object({ username: z.string() }) });
const { result: user } = orgSchema.parse(JSON.parse(await sf('org', 'display', '--json')));
console.log(`Org: ${user.username}\n`);

const querySchema = z.object({
  result: z.object({ records: z.array(z.record(z.string(), z.unknown())) }),
});

/** Reads the records of one object, with "Project__r": { "Slug__c" } as "Project__r.Slug__c". */
async function readRecords(object: string, fields: string[]): Promise<ExistingRecord[]> {
  const query = `SELECT ${['Id', ...fields].join(', ')} FROM ${object}`;
  const { result } = querySchema.parse(
    JSON.parse(await sf('data', 'query', '--json', '--query', query)),
  );
  return result.records.map((record) =>
    Object.fromEntries(
      ['Id', ...fields].map((field) => [
        field,
        field
          .split('.')
          .reduce<unknown>((value, name) => (value as Record<string, unknown>)[name], record),
      ]),
    ),
  ) as ExistingRecord[];
}

const resultSchema = z.array(
  z.object({ success: z.boolean(), errors: z.array(z.object({ message: z.string() })) }),
);

/** All records of one call are saved, or none. A second run then finds a clean state. */
async function save(method: 'POST' | 'PATCH', object: string, records: SalesforceRecord[]) {
  if (records.length === 0) return;
  const body = {
    allOrNone: true,
    records: records.map(({ 'Project__r.Slug__c': project, ...fields }) => ({
      attributes: { type: object },
      ...fields,
      // The parent of an existing record is already right, because it is part of what identifies it.
      ...(project && method === 'POST' && { Project__r: { Slug__c: project } }),
    })),
  };
  const folder = await mkdtemp(join(tmpdir(), 'portfolio-import-'));
  try {
    const file = join(folder, 'body.json');
    await writeFile(file, JSON.stringify(body));
    const path = `/services/data/v${apiVersion}/composite/sobjects`;
    const output = await sf(
      'api',
      'request',
      'rest',
      path,
      '--method',
      method,
      '--body',
      `@${file}`,
    );
    const errors = resultSchema.parse(JSON.parse(output)).flatMap((result) => result.errors);
    if (errors.length > 0) {
      const messages = [...new Set(errors.map(({ message }) => message))].join('\n  ');
      throw new Error(`Salesforce rejected ${object}:\n  ${messages}`);
    }
  } finally {
    await rm(folder, { recursive: true });
  }
}

const imports = toObjects(checked.data);
const plans: Plan[] = await Promise.all(
  imports.map(async (entry) => {
    const [first] = entry.records;
    const fields = first ? Object.keys(first) : [...entry.identity];
    return planImport(entry, await readRecords(entry.object, fields));
  }),
);

for (const { object, create, update, unchanged, extra } of plans) {
  console.log(
    `${object.padEnd(16)} create ${create.length}, update ${update.length}, unchanged ${unchanged}`,
  );
  for (const name of extra) console.log(`  only in Salesforce, left alone: ${name}`);
}

if (process.argv.includes('--apply')) {
  // One object after another, because a decision or an item needs its project.
  for (const { object, create, update } of plans) {
    await save('POST', object, create);
    await save('PATCH', object, update);
  }
  console.log('\nDone.');
} else {
  console.log('\nNothing was changed. Add "-- --apply" to import.');
}
