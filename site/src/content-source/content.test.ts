import { describe, expect, it } from 'vitest';
import portfolio from '../../content/portfolio.json';
import { parseContent } from './content';

type Json = Record<string, unknown>;

const project = { slug: 'first', title: 'First', summary: 'A summary.', imageKey: 'form' };
const decision = { project: 'first', question: 'Why?', choice: 'This.', reason: 'Because.' };

/** The smallest valid document, with parts replaced. */
function parse(changes: Json = {}) {
  const document = {
    candidate: portfolio.candidate,
    experience: [],
    credentials: [],
    skills: [],
    projects: [project],
    decisions: [],
    projectItems: [],
    ...changes,
  };
  return parseContent(document, 'test');
}

const withCandidate = (changes: Json) =>
  parse({ candidate: { ...portfolio.candidate, ...changes } }).candidate;

const withProject = (changes: Json) =>
  parse({ projects: [{ ...project, ...changes }] }).projects[0];

describe('the local content file', () => {
  it('is valid', () => {
    expect(() => parseContent(portfolio, 'local')).not.toThrow();
  });

  it('has no unfinished text, so nothing is hidden by accident', () => {
    expect(JSON.stringify(portfolio)).not.toMatch(/\[(FILL|YOUR|TODO|TBD)|"SKIP"|""/i);
  });

  it('never claims more superbadges than the profile total', () => {
    const { candidate, credentials } = parseContent(portfolio, 'local');
    const listed = credentials.filter(({ type }) => type === 'Superbadge');
    expect(listed.length).toBeLessThanOrEqual(candidate.superbadges);
  });
});

describe('unfinished content', () => {
  it.each([
    null,
    '',
    '  ',
    'SKIP',
    '[FILL: links, or SKIP]',
    '[YOUR RESULT] Hours saved',
    '[later]',
  ])('treats %j as missing in an optional field', (value) => {
    expect(withProject({ result: value })?.result).toBeUndefined();
  });

  it('keeps real text, including text with brackets in it', () => {
    expect(withProject({ result: 'Two steps [not five].' })?.result).toBe('Two steps [not five].');
  });

  it('is left out of lists', () => {
    expect(withCandidate({ about: ['Real.', '[FILL]', 'SKIP'] }).about).toEqual(['Real.']);
  });

  it.each(['', 'SKIP', '[FILL: headline]'])(
    'stops the build in a required field: %j',
    (headline) => {
      expect(() => withCandidate({ headline })).toThrow('candidate.headline');
    },
  );
});

describe('validation', () => {
  it('names the source and the field', () => {
    expect(() => withCandidate({ badges: 'many' })).toThrow(/"test" source.*candidate\.badges/s);
  });

  it('rejects a misspelt field instead of hiding its content', () => {
    expect(() => withProject({ reslut: 'Faster.' })).toThrow('reslut');
  });

  it.each(['javascript:alert(1)', 'http://example.com', 'example.com'])(
    'rejects the link %s',
    (linkedinUrl) => {
      expect(() => withCandidate({ linkedinUrl })).toThrow('candidate.linkedinUrl');
    },
  );

  it.each(['2025-13', '25-01', 'December 2025'])('rejects the date %s', (startDate) => {
    const entry = { type: 'Work', title: 'Developer', organisation: 'Company', startDate };
    expect(() => parse({ experience: [entry] })).toThrow('startDate');
  });

  it('rejects an end date on a current role', () => {
    const entry = { type: 'Work', title: 'Developer', organisation: 'Company' };
    expect(() => parse({ experience: [{ ...entry, isCurrent: true, endDate: '2025' }] })).toThrow(
      'must be empty for a current entry',
    );
  });

  it('rejects two projects with one address', () => {
    expect(() => parse({ projects: [project, project] })).toThrow('already used');
  });

  it('rejects a decision that belongs to no project', () => {
    expect(() => parse({ decisions: [{ ...decision, project: 'other' }] })).toThrow(
      'not the slug of a project',
    );
  });

  it('rejects a screen without an image', () => {
    expect(() =>
      parse({ projectItems: [{ project: 'first', type: 'Screen', text: 'The form' }] }),
    ).toThrow('is needed for a screen');
  });

  it('rejects half of a before and after comparison', () => {
    const before = { project: 'first', type: 'Before screen', text: 'Old', imageKey: 'old' };
    const after = { ...before, type: 'After screen' };
    expect(() => parse({ projectItems: [before] })).toThrow('or neither');
    expect(() => parse({ projectItems: [before, { ...after, showOnSite: false }] })).toThrow(
      'or neither',
    );
    expect(() => parse({ projectItems: [before, after] })).not.toThrow();
  });

  it('rejects a drawing that does not exist for a step', () => {
    const step = { project: 'first', type: 'Step', text: 'Start' };
    expect(() => parse({ projectItems: [{ ...step, imageKey: 'rocket' }] })).toThrow('website');
    expect(() => parse({ projectItems: [step] })).not.toThrow();
  });
});

describe('preparing content for pages', () => {
  it('puts decisions and items inside their project', () => {
    const { projects } = parse({
      projects: [project, { ...project, slug: 'second' }],
      decisions: [decision],
      projectItems: [{ project: 'second', type: 'Goal', text: 'Be quick.' }],
    });
    expect(projects.map(({ decisions, items }) => [decisions.length, items.length])).toEqual([
      [1, 0],
      [0, 1],
    ]);
  });

  it('leaves out hidden records of every kind', () => {
    const hidden = { showOnSite: false };
    const content = parse({
      credentials: [{ name: 'Hidden', type: 'Status', ...hidden }],
      projects: [project, { ...project, slug: 'second', ...hidden }],
      decisions: [{ ...decision, ...hidden }],
    });
    expect(content.credentials).toEqual([]);
    expect(content.projects.map(({ slug }) => slug)).toEqual(['first']);
    expect(content.projects[0]?.decisions).toEqual([]);
  });
});
