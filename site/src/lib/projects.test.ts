import { describe, expect, it } from 'vitest';
import type { ProjectWithDetails } from '../content-source';
import { neighbours, projectSections, projectTone } from './projects';

it('gives each project a colour and repeats them after the third', () => {
  expect([0, 1, 2, 3].map(projectTone)).toEqual(['pale', 'navy', 'sky', 'pale']);
});

describe('projectSections', () => {
  const bare: ProjectWithDetails = {
    slug: 'first',
    title: 'First',
    summary: 'A summary.',
    imageKey: 'form',
    tools: [],
    showOnSite: true,
    decisions: [],
    items: [],
  };
  const ids = (changes: Partial<ProjectWithDetails>) =>
    projectSections({ ...bare, ...changes }).map(({ id }) => id);

  it('leaves out every section without content', () => {
    expect(ids({})).toEqual([]);
  });

  it('shows a section as soon as one of its parts is known', () => {
    expect(ids({ challenge: 'Limits.', testing: 'By hand.', lessonNext: 'More.' })).toEqual([
      'problem',
      'how',
      'learned',
    ]);
  });

  it('needs both numbers to show a change', () => {
    expect(ids({ resultBefore: '10' })).toEqual([]);
    expect(ids({ resultBefore: '10', resultAfter: '5' })).toEqual(['results']);
  });

  it('finds the sections that are made of items', () => {
    const item = { project: 'first', text: 'Text.', showOnSite: true };
    expect(
      ids({
        items: [
          { ...item, type: 'My work' },
          { ...item, type: 'Screen', imageKey: 'form' },
        ],
      }),
    ).toEqual(['part', 'screens']);
  });
});

describe('neighbours', () => {
  it('goes round in a circle', () => {
    expect(neighbours(['a', 'b', 'c'], 0)).toEqual({ next: 'b', previous: 'c' });
    expect(neighbours(['a', 'b', 'c'], 2)).toEqual({ next: 'a', previous: 'b' });
  });

  it('never offers the same project twice, or the page itself', () => {
    expect(neighbours(['a', 'b'], 0)).toEqual({ next: 'b' });
    expect(neighbours(['a'], 0)).toEqual({});
  });
});
