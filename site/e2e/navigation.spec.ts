import { expect, test } from '@playwright/test';
import { styleguideUrl } from '../playwright.config';
import { expectNoViolations } from './accessibility';

test.describe('header', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // Skills is shorter than half a screen, so it is the section most easily skipped.
  for (const section of ['Projects', 'Skills', 'About']) {
    test(`marks ${section} after its link is used`, async ({ page }) => {
      await page.goto(styleguideUrl);
      const nav = page.getByRole('navigation', { name: 'Main' });
      await expect(nav.locator('[aria-current]')).toHaveCount(0);

      await nav.getByRole('link', { name: section }).click();

      await expect(nav.locator('[aria-current]')).toHaveText(section);
    });
  }

  test('marks the last section at the end of the page', async ({ page }) => {
    await page.goto(styleguideUrl);

    await page.keyboard.press('End');

    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.locator('[aria-current]')).toHaveText('Contact');
  });

  test('has no menu button on a wide screen', async ({ page }) => {
    await page.goto(styleguideUrl);

    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
  });
});

test.describe('phone menu', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(styleguideUrl);
    await page.getByRole('button', { name: 'Menu' }).press('Enter');
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
  });

  test('is accessible', async ({ page }) => {
    await expectNoViolations(page);
  });

  test('keeps focus out of the page behind it', async ({ page }) => {
    const places = new Set<string>();
    for (const key of ['Tab', 'Shift+Tab']) {
      // The menu has nine controls, so twelve steps go past the end and around.
      for (let step = 0; step < 12; step++) {
        await page.keyboard.press(key);
        places.add(
          await page.evaluate(() => {
            const focused = document.activeElement;
            // The body means that focus is on the browser's own controls.
            if (!focused || focused === document.body) return 'browser';
            return focused.closest('dialog') ? 'menu' : `page: ${focused.outerHTML}`;
          }),
        );
      }
    }

    expect(places).toContain('menu');
    expect([...places].filter((place) => place.startsWith('page'))).toEqual([]);
  });

  test('closes on Escape and returns focus', async ({ page }) => {
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  test('closes with its button and returns focus', async ({ page }) => {
    await page.getByRole('button', { name: 'Close' }).click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('closes after a link and goes to the section', async ({ page }) => {
    await page.getByRole('dialog').getByRole('link', { name: 'Skills' }).click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).toHaveURL(/#skills$/);
    await expect(page.locator('#skills')).toBeInViewport();
  });

  test('closes when the window becomes wide', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });

  test('a phone shows the header links and every project detail', async ({ page }) => {
    await page.goto(styleguideUrl);

    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Certifications' })).toBeVisible();
    await expect(page.getByText('Sample role.').first()).toBeVisible();
  });
});
