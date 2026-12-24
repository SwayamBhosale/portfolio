import { describe, expect, it } from 'vitest';
import { currentSection } from './navigation';

const sections = [
  { id: 'projects', top: -400 },
  { id: 'experience', top: 100 },
  { id: 'contact', top: 700 },
];

describe('currentSection', () => {
  it('is the last section that has passed the marker line', () => {
    expect(currentSection(sections, 405, false)).toBe('experience');
  });

  it('is empty above the first section', () => {
    expect(currentSection([{ id: 'projects', top: 900 }], 405, false)).toBeUndefined();
  });

  it('is the last section at the end of the page, even if it is short', () => {
    expect(currentSection(sections, 405, true)).toBe('contact');
  });
});
