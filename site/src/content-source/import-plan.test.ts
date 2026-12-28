import { describe, expect, it } from 'vitest';
import portfolio from '../../content/portfolio.json';
import { planImport, toObjects, type ExistingRecord } from './import-plan';
import { contentSchema } from './schema';

const objects = toObjects(contentSchema.parse(portfolio));

const find = (name: string) => {
  const entry = objects.find(({ object }) => object === name);
  if (!entry) throw new Error(`No import for ${name}`);
  return entry;
};

/** The records as Salesforce returns them after an import. */
const imported = (name: string): ExistingRecord[] =>
  find(name).records.map((record, index) => ({ ...record, Id: `id-${index}` }));

describe('planning an import', () => {
  it('creates everything in an empty org', () => {
    for (const entry of objects) {
      expect(planImport(entry, [])).toMatchObject({ create: entry.records, update: [], extra: [] });
    }
  });

  it('changes nothing the second time', () => {
    for (const entry of objects) {
      expect(planImport(entry, imported(entry.object))).toEqual({
        object: entry.object,
        create: [],
        update: [],
        unchanged: entry.records.length,
        extra: [],
      });
    }
  });

  it('updates only the record that differs, and keeps its Id', () => {
    const existing = imported('Credential__c');
    Object.assign(existing[1] ?? {}, { Issued_Date__c: '2020' });
    const plan = planImport(find('Credential__c'), existing);
    expect(plan.create).toEqual([]);
    expect(plan.update.map(({ Id }) => Id)).toEqual(['id-1']);
  });

  it('finds a record that was made by hand, whatever its letter case', () => {
    const [first] = imported('Project__c');
    const existing = [
      { ...first, Id: 'by-hand', Slug__c: String(first?.['Slug__c']).toUpperCase() },
    ];
    const plan = planImport(find('Project__c'), existing);
    expect(plan.update.map(({ Id }) => Id)).toEqual(['by-hand']);
    expect(plan.create).toHaveLength(portfolio.projects.length - 1);
  });

  it('ignores a difference in line endings', () => {
    const existing = imported('Experience__c').map((record) => ({
      ...record,
      Highlights__c: String(record['Highlights__c']).replaceAll('\n', '\r\n'),
    }));
    expect(planImport(find('Experience__c'), existing).unchanged).toBe(existing.length);
  });

  it('reports a record that is only in Salesforce and leaves it alone', () => {
    const extra = { Id: 'new', Type__c: 'Status', Name: 'Newer credential' };
    const plan = planImport(find('Credential__c'), [...imported('Credential__c'), extra]);
    expect(plan.extra).toEqual(['Status / Newer credential']);
    expect([...plan.create, ...plan.update]).toEqual([]);
  });

  it('stops when Salesforce already has a duplicate', () => {
    const [first] = imported('Skill__c');
    if (!first) throw new Error('The file has no skills');
    expect(() => planImport(find('Skill__c'), [first, { ...first, Id: 'copy' }])).toThrow(
      'already has two records',
    );
  });

  it('writes the options of a decision the way the content API reads them', () => {
    const decisions = toObjects(
      contentSchema.parse({
        ...portfolio,
        decisions: [
          {
            project: portfolio.projects[0]?.slug,
            question: 'Events or a schedule?',
            options: [{ name: 'Events', forAndAgainst: 'Fast' }, { name: 'Schedule' }],
            choice: 'Events',
            reason: 'Speed.',
          },
        ],
      }),
    ).find(({ object }) => object === 'Decision__c');
    expect(decisions?.records[0]).toMatchObject({ Options__c: 'Events | Fast\nSchedule' });
  });
});
