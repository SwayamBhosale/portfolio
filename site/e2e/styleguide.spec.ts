import { expect, test } from '@playwright/test';
import { styleguideUrl } from '../playwright.config';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

test('a production build does not contain the styleguide', async ({ page }) => {
  const response = await page.goto('/styleguide');

  expect(response?.status()).toBe(404);
});

for (const width of [1440, 1024, 390, 360]) {
  test(`every component is accessible and fits at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(styleguideUrl);

    await expectNoSidewaysScroll(page);
    await expectNoViolations(page);
  });
}

test.describe('components', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(styleguideUrl);
  });

  test('a field without a value is not shown', async ({ page }) => {
    const card = page.getByRole('article').filter({ hasText: 'Decision__c' });

    await expect(card.getByText('What it cost')).toBeVisible();
    await expect(card.getByText('What it changed')).toHaveCount(0);
  });

  test('a project with little content has no empty parts', async ({ page }) => {
    const card = page.getByRole('article').filter({ hasText: 'little content' });

    await expect(card.getByRole('heading')).toBeVisible();
    await expect(card.getByRole('link')).toHaveCount(0);
    await expect(card.getByRole('button')).toHaveCount(0);
    await expect(card.getByText('Built with')).toHaveCount(0);
  });

  test('every badge image loads', async ({ page }) => {
    const badges = page.getByRole('img', { name: /badge$/ });

    await expect(badges).toHaveCount(4);
    for (const badge of await badges.all()) {
      await badge.scrollIntoViewIfNeeded();
      await expect(badge).toHaveJSProperty('complete', true);
      expect(await badge.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(
        0,
      );
    }
  });

  test('the web fonts are used', async ({ page }) => {
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter(({ status }) => status === 'loaded').map((f) => f.family);
    });

    expect(loaded.join()).toContain('Source Serif 4');
    expect(loaded.join()).toContain('Libre Franklin');
  });
});

test('the plus button shows one project at a time with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(styleguideUrl);
  const closed = page.getByRole('button', { name: 'Quick look: Sample project with every field' });
  const open = page.getByRole('button', { name: 'Quick look: Sample project, open' });
  const role = page.getByRole('article').filter({ has: closed }).getByText('Sample role.');
  await expect(role).toBeHidden();

  await closed.press('Enter');

  await expect(closed).toHaveAttribute('aria-expanded', 'true');
  await expect(role).toBeVisible();
  await expect(open).toHaveAttribute('aria-expanded', 'false');
});
