import { expect, test, type Page } from '@playwright/test';
import { sampleProjectUrl } from '../playwright.config';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';
import { nextControl } from './keyboard';

/** The site as different people meet it: enlarged, with the keyboard only or on a slow connection. */

const addresses = [
  ['the home page', '/'],
  ['a project page', '/projects/salesforce-zendesk-integration'],
  ['a project page with every section', sampleProjectUrl],
  ['the 404 page', '/this-page-does-not-exist'],
] as const;

test.describe('first screen of a phone', () => {
  test.use({
    viewport: { width: 360, height: 640 },
    contextOptions: { reducedMotion: 'reduce' },
  });

  test('says who, what and where to go next', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Swayam Bhosale' }),
    ).toBeInViewport();
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("I'm a Salesforce developer")).toBeInViewport({ ratio: 1 });
  });
});

test('the home page leads to the résumé and the profiles', async ({ page, request }) => {
  await page.goto('/');

  const resume = page.locator('main a[href="/resume.pdf"]').first();
  await expect(resume).toBeVisible();
  expect((await request.get('/resume.pdf')).headers()['content-type']).toBe('application/pdf');
  for (const address of [
    'https://www.linkedin.com/in/swayambhosale/',
    'https://github.com/SwayamBhosale',
    'https://www.salesforce.com/trailblazer/swayambhosale',
  ]) {
    await expect(page.locator(`main a[href="${address}"]`).first(), address).toBeVisible();
  }
});

test.describe('zoom', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  // A browser that enlarges a page gives it fewer pixels to work with. 1440 px at 200% leaves 720,
  // and 1280 px at 400% leaves 320, the narrowest width that WCAG 2.2 AA asks for.
  for (const [zoom, viewport] of [
    ['200%', { width: 720, height: 450 }],
    ['400%', { width: 320, height: 256 }],
  ] as const) {
    for (const [name, address] of addresses) {
      test(`${name} works at ${zoom}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto(address);

        await expectNoSidewaysScroll(page);
        await expectNoViolations(page);
      });
    }
  }

  test('nothing is cut off when only the text is twice as large', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });

    await expectNoSidewaysScroll(page);
    const cut = await page
      .locator('main :is(h1, h2, h3, p, li, dt, dd, a, button, label)')
      .evaluateAll((all) =>
        all
          .filter((element) => !element.closest('[aria-hidden], .details, [hidden]'))
          .filter((element) => {
            const { overflowX, overflowY } = getComputedStyle(element);
            return (
              (overflowX !== 'visible' && element.scrollWidth > element.clientWidth + 1) ||
              (overflowY !== 'visible' && element.scrollHeight > element.clientHeight + 1)
            );
          })
          .map(({ textContent }) => textContent.trim().slice(0, 60)),
      );
    expect(cut).toEqual([]);
  });
});

test.describe('keyboard only', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  /** What is wrong with the focus right now, or nothing. */
  const inspectFocus = (page: Page) =>
    page.evaluate(() => {
      const focused = document.activeElement;
      if (!focused || focused === document.body) return { name: '', problem: '' };
      const name = `${focused.tagName} ${(focused.getAttribute('aria-label') ?? focused.textContent).trim().slice(0, 40)}`;
      const box = focused.getBoundingClientRect();
      // Firefox does not scroll to a control when a part of it is on screen, and that is enough.
      const left = Math.max(box.left, 0);
      const top = Math.max(box.top, 0);
      const width = Math.min(box.right, window.innerWidth) - left;
      const height = Math.min(box.bottom, window.innerHeight) - top;
      // Some of that part has to be on top, and not under the header or the messenger.
      const seen =
        width > 0 &&
        height > 0 &&
        [0.1, 0.5, 0.9].some((x) =>
          [0.1, 0.5, 0.9].some((y) => {
            const hit = document.elementFromPoint(left + width * x, top + height * y);
            return Boolean(hit && (focused.contains(hit) || hit.contains(focused)));
          }),
        );
      // The link of a project card is marked by an outline around the whole card.
      const marked = [focused, focused.closest('article')].some((element) => {
        if (!element) return false;
        const { outlineStyle, outlineWidth } = getComputedStyle(element);
        return outlineStyle !== 'none' && Number.parseFloat(outlineWidth) >= 2;
      });
      return { name, problem: !seen ? 'is covered' : !marked ? 'has no visible focus' : '' };
    });

  for (const [name, address] of addresses) {
    test(`every control of ${name} can be reached and seen`, async ({ page }) => {
      await page.goto(address);
      const key = nextControl(page);
      const reached: string[] = [];
      const problems: string[] = [];

      // More steps than any page has controls. It ends where the focus leaves the page.
      for (let step = 0; step < 120; step++) {
        await page.keyboard.press(key);
        let { name: control, problem } = await inspectFocus(page);
        // A browser may scroll to the control a moment after it has the focus.
        for (let wait = 0; problem && wait < 5; wait++) {
          await page.waitForTimeout(100);
          ({ name: control, problem } = await inspectFocus(page));
        }
        if (!control) break;
        reached.push(control);
        if (problem) problems.push(`${control} ${problem}`);
      }

      expect(problems).toEqual([]);
      expect(reached[0]).toBe('A Skip to content');
      expect(reached.length).toBeGreaterThan(5);
      expect(reached.length).toBeLessThan(120);
    });
  }
});

test.describe('slow connection', () => {
  test('the text can be read before the scripts and fonts arrive', async ({ page }) => {
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\.(js|woff2)$/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText("I'm a Salesforce developer")).toBeVisible();
    await expect(page.locator('main a[href="/resume.pdf"]').first()).toBeVisible();
    release();
  });

  for (const width of [1440, 360]) {
    test(`nothing jumps when fonts and images arrive late at ${width} px`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Only Chromium measures layout shift');
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript(() => {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) {
            const { dataset } = document.documentElement;
            dataset['shift'] = String(Number(dataset['shift'] ?? 0) + entry.value);
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.route(/\.(woff2|webp|png|jpe?g)$/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 600));
        await route.continue();
      });

      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);

      const shift = await page.evaluate(() =>
        Number(document.documentElement.dataset['shift'] ?? 0),
      );
      expect(shift).toBeLessThan(0.02);
    });
  }
});
