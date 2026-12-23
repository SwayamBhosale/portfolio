import { describe, expect, it } from 'vitest';
import { pageTitle } from './site';

describe('pageTitle', () => {
  it('uses the full site title on the home page', () => {
    expect(pageTitle()).toBe('Swayam Bhosale, Salesforce and Agentforce Developer');
  });

  it('puts the page name first on other pages', () => {
    expect(pageTitle('Page not found')).toBe('Page not found | Swayam Bhosale');
  });
});
