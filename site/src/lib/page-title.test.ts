import { describe, expect, it } from 'vitest';
import { pageTitle } from './page-title';

const candidate = { name: 'Test Person', pageTitle: 'Test Person, Developer' };

describe('pageTitle', () => {
  it('uses the full title on the home page', () => {
    expect(pageTitle(candidate)).toBe('Test Person, Developer');
  });

  it('puts the page name first on other pages', () => {
    expect(pageTitle(candidate, 'Page not found')).toBe('Page not found | Test Person');
  });
});
