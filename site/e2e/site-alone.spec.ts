import { expect, test } from '@playwright/test';
import { siteAloneUrl } from '../playwright.config';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

/** The site with the contact form and the assistant turned off, as when Salesforce has a problem. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const path of ['/', '/projects/salesforce-zendesk-integration']) {
  test(`${path} is complete without the form and the assistant`, async ({ page }) => {
    const calls: string[] = [];
    const problems: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/')) calls.push(request.url());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });

    await page.goto(`${siteAloneUrl}${path}`);

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('form, dialog.assistant')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Ask my messenger' })).toHaveCount(0);
    await expectNoViolations(page);
    await expectNoSidewaysScroll(page);
    expect(calls).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('the contact section still offers the email address', async ({ page }) => {
  await page.goto(`${siteAloneUrl}/#contact`);

  const email = page.locator('#contact').getByRole('link', { name: /@/ });
  await expect(email).toBeVisible();
  await expect(email).toHaveAttribute('href', /^mailto:.+@/);
});
