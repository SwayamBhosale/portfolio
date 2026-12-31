import { expect, test, type Page } from '@playwright/test';
import { sampleProjectUrl } from '../playwright.config';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

const wide = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

const sectionNames = [
  'In short',
  'The problem',
  'My part',
  'Decisions',
  'How it works',
  'Screens',
  'Results',
  'What I learned',
];

test.describe('layout', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  // One width on each side of every layout change.
  for (const width of [1920, 1440, 1380, 1261, 1260, 1024, 761, 760, 390, 360]) {
    test(`every section is accessible and fits at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(sampleProjectUrl);

      await expectNoSidewaysScroll(page);
      await expectNoViolations(page);
    });
  }
});

test.describe('section navigation', () => {
  test.use({ viewport: wide });

  test('leads to every section with the keyboard and marks the one being read', async ({
    page,
  }) => {
    // Without smooth scrolling. Chromium sometimes stops a smooth scroll that begins just after
    // loading, also on a page without scripts, and that is not what this test is about.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(sampleProjectUrl);
    const nav = page.getByRole('navigation', { name: 'On this page' });
    await expect(nav.getByRole('link')).toHaveText(sectionNames);
    await expect(nav.locator('[aria-current]')).toHaveCount(0);

    for (const name of sectionNames) {
      await nav.getByRole('link', { name }).press('Enter');
      await expect(nav.locator('[aria-current]')).toHaveText(name);
    }
  });

  test('becomes a line under the header on a smaller screen', async ({ page }) => {
    await page.setViewportSize({ width: 1260, height: 800 });
    await page.goto(sampleProjectUrl);
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeHidden();

    const line = page.locator('.progress');
    const width = async () => (await line.boundingBox())?.width ?? 0;
    expect(await width()).toBe(0);
    await page.keyboard.press('End');
    await expect.poll(width).toBeGreaterThan(1000);
  });
});

test('the project about this site has a picture of the architecture and its code', async ({
  page,
}) => {
  // An accessibility check in the middle of an entrance would measure text that is half faded in.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/this-portfolio');

  const picture = page.getByRole('img', { name: /the browser talks only to Vercel/ }).first();
  await picture.scrollIntoViewIfNeeded();
  await expect(picture).toHaveJSProperty('complete', true);
  expect(await picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(
    0,
  );
  await expect(page.getByRole('link', { name: 'Code on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/SwayamBhosale/portfolio',
  );
  await expectNoViolations(page);
  await expectNoSidewaysScroll(page);
});

test('a real project shows no empty section', async ({ page }) => {
  await page.goto('/projects/government-form-filling');

  const sections = page.locator('main section');
  expect(await sections.count()).toBeGreaterThan(0);
  for (const section of await sections.all()) {
    const heading = await section.getByRole('heading').first().innerText();
    const text = await section.innerText();
    expect(text.replace(heading, '').trim(), heading).not.toBe('');
  }
});

test.describe('comparison', () => {
  const cut = (page: Page) =>
    page
      .locator('.compare .frame')
      .evaluate((frame) => getComputedStyle(frame).getPropertyValue('--cut'));

  test('moves with the arrow keys and says where it is', async ({ page }) => {
    await page.goto(sampleProjectUrl);
    const slider = page.getByRole('slider', { name: 'Compare before and after' });

    await slider.press('ArrowRight');
    expect(await cut(page)).toBe('51%');
    await expect(slider).toHaveAttribute('aria-valuetext', '51% before, 49% after');

    await slider.press('Home');
    expect(await cut(page)).toBe('0%');
    await slider.press('End');
    expect(await cut(page)).toBe('100%');
  });

  test('moves to where it is touched', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'A desktop has no touch screen');
    await page.goto(sampleProjectUrl);
    const slider = page.getByRole('slider', { name: 'Compare before and after' });
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    if (!box) throw new Error('The slider is not visible');

    await page.touchscreen.tap(box.x + box.width * 0.2, box.y + box.height / 2);

    await expect.poll(async () => Number.parseInt(await cut(page))).toBeLessThan(35);
  });
});

test.describe('screenshot viewer', () => {
  const viewer = (page: Page) => page.getByRole('dialog', { name: 'Screenshots' });
  const opener = (page: Page) => page.getByRole('link', { name: 'Sample detail' });

  test('works with the keyboard and returns focus', async ({ page }) => {
    await page.goto(sampleProjectUrl);
    await opener(page).press('Enter');

    await expect(viewer(page)).toBeVisible();
    await expect(viewer(page)).toContainText('Screenshot 2 of 3');
    await expect(viewer(page).getByRole('img', { name: 'Sample detail' })).toBeInViewport();

    await page.keyboard.press('ArrowRight');
    await expect(viewer(page)).toContainText('Screenshot 3 of 3');
    await expect(viewer(page).getByRole('img', { name: 'Sample tall screen' })).toBeInViewport();
    await expect(viewer(page).getByRole('button', { name: 'Next' })).toBeDisabled();

    // Two quick presses must not lose one while the first is still moving.
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(viewer(page).getByRole('img', { name: 'Sample main screen' })).toBeInViewport({
      ratio: 0.9,
    });
    await expect(viewer(page)).toContainText('Screenshot 1 of 3');

    await page.keyboard.press('Escape');
    await expect(viewer(page)).toBeHidden();
    await expect(opener(page)).toBeFocused();
  });

  for (const viewport of [wide, phone]) {
    test(`is accessible and fits the screen at ${viewport.width} px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(sampleProjectUrl);
      await page.getByRole('link', { name: 'Sample tall screen' }).click();
      const picture = viewer(page).getByRole('img', { name: 'Sample tall screen' });

      await expect(picture).toHaveJSProperty('complete', true);
      await expect(picture).toBeInViewport({ ratio: 1 });
      await expectNoViolations(page);
    });
  }

  test('follows a swipe', async ({ page }) => {
    await page.goto(sampleProjectUrl);
    await opener(page).click();
    await expect(viewer(page)).toContainText('Screenshot 2 of 3');

    // A swipe is the browser's own scrolling, so scrolling the strip is the same thing.
    await page.locator('.strip').evaluate((strip) => {
      strip.scrollTo({ left: 0, behavior: 'instant' });
    });

    await expect(viewer(page)).toContainText('Screenshot 1 of 3');
    await expect(viewer(page).getByRole('button', { name: 'Previous' })).toBeDisabled();
  });
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves by itself', async ({ page }) => {
    await page.goto(sampleProjectUrl);
    await page.keyboard.press('End');

    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows every section, both compared pictures and links to the screenshots', async ({
    page,
    request,
  }) => {
    await page.goto(sampleProjectUrl);

    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(sectionNames.length);
    for (const heading of await page.getByRole('heading', { level: 2 }).all()) {
      await expect(heading).toBeVisible();
    }
    const before = await page.getByRole('img', { name: /before the work/ }).boundingBox();
    const after = await page.getByRole('img', { name: /after the work/ }).boundingBox();
    expect(before?.y).toBeGreaterThanOrEqual((after?.y ?? 0) + (after?.height ?? 0) - 1);
    await expect(page.getByRole('slider')).toBeHidden();

    const picture = await page.getByRole('link', { name: 'Sample detail' }).getAttribute('href');
    const response = await request.get(new URL(picture ?? '', sampleProjectUrl).href);
    expect(response.headers()['content-type']).toContain('image/');
  });
});
