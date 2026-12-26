import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

const pages = [
  {
    name: 'home page',
    path: '/',
    status: 200,
    heading: 'I connect Salesforce to the systems your business runs on.',
    title: 'Swayam Bhosale, Salesforce and Agentforce Developer',
  },
  {
    name: 'project page',
    path: '/projects/government-form-filling',
    status: 200,
    heading: 'Automated government form filling',
    title: 'Automated government form filling | Swayam Bhosale',
  },
  {
    name: '404 page',
    path: '/this-page-does-not-exist',
    status: 404,
    heading: 'Page not found',
    title: 'Page not found | Swayam Bhosale',
  },
];

for (const { name, path, status, heading, title } of pages) {
  test.describe(name, () => {
    test('loads with one main heading and the right title', async ({ page }) => {
      const response = await page.goto(path);

      expect(response?.status()).toBe(status);
      await expect(page).toHaveTitle(title);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    });

    test('has no accessibility violations', async ({ page }) => {
      await page.goto(path);

      await expectNoViolations(page);
    });

    test('does not scroll sideways', async ({ page }) => {
      await page.goto(path);

      await expectNoSidewaysScroll(page);
    });

    test('asks search engines not to index it before launch', async ({ page }) => {
      await page.goto(path);

      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });
  });
}

test('the 404 page leads back to the home page with the keyboard', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Go to the home page' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the home page is readable', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText("I'm a Salesforce developer")).toBeVisible();
  });
});
