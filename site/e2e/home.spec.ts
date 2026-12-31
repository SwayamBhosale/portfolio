import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

const wide = { width: 1440, height: 900 };

/** Visits the whole page, so that everything that plays on entry has been on screen. */
async function scrollThrough(page: Page, visit?: () => Promise<void>): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < height; top += 600) {
    await page.evaluate((y) => {
      window.scrollTo({ top: y, behavior: 'instant' });
    }, top);
    await visit?.();
  }
}

test.describe('content', () => {
  test('has no placeholder and no link that leads nowhere', async ({ page, request }) => {
    await page.goto('/');

    await expect(page.locator('body')).not.toContainText(/\[|SKIP|FILL|TODO|undefined/);
    const links = await page
      .locator('a')
      .evaluateAll((all) => all.map((link) => link.getAttribute('href') ?? ''));
    expect(links).not.toContain('');
    for (const link of new Set(links)) {
      if (link.startsWith('/#') || link.startsWith('#')) {
        await expect(page.locator(link.slice(link.indexOf('#')))).toHaveCount(1);
      } else if (link.startsWith('/')) {
        expect((await request.get(link)).status(), link).toBe(200);
      } else {
        expect(link).toMatch(/^(https|mailto):/);
      }
    }
  });

  test('does not show a picture of somebody else as Swayam', async ({ page }) => {
    await page.goto('/');
    const frame = page.locator('#about figure');

    // A portrait says whose it is. Without one, the kingfisher hangs there under its own name.
    const portraits = await frame.getByRole('img').count();
    await expect(frame).toHaveText(portraits > 0 ? /^Swayam/ : 'My messenger');
  });

  test('shows the sections in the order of the header links', async ({ page }) => {
    await page.goto('/');

    const sections = await page
      .locator('main section[id]')
      .evaluateAll((all) => all.map(({ id }) => id));
    expect(sections).toEqual([
      'projects',
      'experience',
      'certifications',
      'skills',
      'about',
      'contact',
    ]);
  });

  test('dates the Trailhead figures and links to the profile', async ({ page }) => {
    await page.goto('/');
    const trail = page.locator('#certifications');

    await expect(trail).toContainText(
      /Figures from my Trailblazer profile, \d{1,2} [A-Z][a-z]+ \d{4}\./,
    );
    await expect(trail.getByRole('link', { name: 'See the profile' })).toBeVisible();
    await expect(page.getByRole('contentinfo')).toContainText('not affiliated with or endorsed');
  });

  for (const width of [1440, 1181, 1180, 390]) {
    test(`has a profile link that nothing covers at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      // A trial does everything except the click, and fails when something else would receive it.
      await page.getByRole('link', { name: 'See the profile' }).click({ trial: true });
    });
  }

  for (const width of [1440, 390, 360]) {
    // Salesforce allows its badges only unaltered.
    test(`does not stretch a badge at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const badges = page.getByRole('img', { name: /badge$/ });

      await expect(badges).toHaveCount(5);
      for (const badge of await badges.all()) {
        await badge.scrollIntoViewIfNeeded();
        await expect(badge).toHaveJSProperty('complete', true);
        const stretch = await badge.evaluate((image: HTMLImageElement) => {
          const shown = image.clientWidth / image.clientHeight;
          return Math.abs(shown / (image.naturalWidth / image.naturalHeight) - 1);
        });
        const fit = await badge.evaluate((image) => getComputedStyle(image).objectFit);
        expect(stretch < 0.02 || fit === 'contain').toBe(true);
      }
    });
  }
});

test.describe('layout', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  // One width on each side of every layout change, and the sizes that the design was checked at.
  for (const width of [1920, 1440, 1300, 1241, 1181, 1180, 1024, 760, 390, 360]) {
    test(`is accessible and fits at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      await expectNoSidewaysScroll(page);
      await expectNoViolations(page);
    });
  }
});

test.describe('project cards', () => {
  test.use({ viewport: wide });

  test('open one at a time with the keyboard, and lead to the project', async ({ page }) => {
    await page.goto('/');
    const first = page.getByRole('button', { name: 'Quick look: Salesforce and Zendesk' });
    const second = page.getByRole('button', { name: 'Quick look: Automated government' });
    const card = page.getByRole('article').filter({ has: first });
    const closedWidth = (await card.boundingBox())?.width ?? 0;

    await first.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(card.getByText('Flow, Apex, Batch Apex, Platform Events, APIs')).toBeVisible();
    await expect
      .poll(async () => (await card.boundingBox())?.width)
      .toBeGreaterThan(closedWidth * 1.4);

    await second.press('Space');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await expect(second).toHaveAttribute('aria-expanded', 'true');

    await page.getByRole('link', { name: 'Salesforce and Zendesk integration' }).press('Enter');
    await expect(page).toHaveURL('/projects/salesforce-zendesk-integration');
    await page.getByRole('link', { name: 'Back to all projects' }).press('Enter');
    await expect(page.locator('#projects')).toBeInViewport();
  });
});

test.describe('opening', () => {
  test.use({ viewport: wide });

  /** Holds the opening on its first frame, so the time the page needs to load does not count. */
  const holdOpening = (page: Page) =>
    page.addInitScript(() => {
      const held = new CSSStyleSheet();
      held.replaceSync(
        '.hero, .hero *, .hero *::before, .hero *::after { animation-play-state: paused !important }',
      );
      document.adoptedStyleSheets = [held];
    });

  /**
   * Returns how long the held opening will take at its present speed. It is not timed with a clock,
   * because that would also measure how busy the computer is.
   */
  const openingTime = (page: Page) =>
    page.evaluate(async () => {
      const steps = (
        document.querySelector('.hero')?.getAnimations({ subtree: true }) ?? []
      ).filter(({ effect }) => Number(effect?.getComputedTiming().duration) < 5000);
      // A new speed counts only from the moment the animation is ready.
      await Promise.all(steps.map(({ ready }) => ready));
      const times = steps.map(
        ({ effect, currentTime, playbackRate }) =>
          (Number(effect?.getComputedTiming().endTime) - Number(currentTime)) / playbackRate,
      );
      return Math.max(...times);
    });

  test('shows the main text from the first frame', async ({ page }) => {
    await page.goto('/');

    // Put every animation back to its first frame.
    const hidden = await page.evaluate(() => {
      const hero = document.querySelector('.hero');
      for (const animation of hero?.getAnimations({ subtree: true }) ?? []) {
        animation.pause();
        animation.currentTime = 0;
      }
      return [...(hero?.querySelectorAll('.word, .intro > *') ?? [])].filter(
        (element) => !element.checkVisibility({ opacityProperty: true }),
      ).length;
    });

    expect(hidden).toBe(0);
  });

  test('is full on a first visit and short on the next', async ({ page }) => {
    await holdOpening(page);
    await page.goto('/');
    expect(await openingTime(page)).toBeGreaterThan(3000);

    await page.reload();
    expect(await openingTime(page)).toBeLessThan(2000);
  });

  test('is skipped by scrolling', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A phone has no mouse wheel');
    await holdOpening(page);
    await page.goto('/');

    await page.mouse.wheel(0, 100);

    await expect.poll(() => openingTime(page)).toBeLessThan(2000);
  });
});

test.describe('motion', () => {
  test.use({ viewport: wide });

  test('leaves headings and figures exactly as they were', async ({ page }) => {
    await page.goto('/');
    const read = () => page.locator('h2, .signpost dd').allTextContents();
    const before = await read();

    await scrollThrough(page, () => page.waitForTimeout(150));

    await expect.poll(read).toEqual(before);
    await expect(page.locator('.word-mask')).toHaveCount(0);
  });

  test('lights the wire up to the section being read', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.knot.lit')).toHaveCount(0);

    await page.locator('#skills').evaluate((section) => {
      section.scrollIntoView({ behavior: 'instant' });
    });

    await expect(page.locator('#skills .knot')).toHaveClass(/lit/);
    await expect(page.locator('#contact .knot')).not.toHaveClass(/lit/);
  });

  test('has no wire on a tablet', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 800 });
    await page.goto('/');

    await expect(page.locator('.page-wire')).toBeHidden();
  });

  test('does no work when nothing moves on screen', async ({ page }) => {
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        document.documentElement.dataset['frames'] = String(
          Number(document.documentElement.dataset['frames'] ?? 0) + 1,
        );
        return request(callback);
      };
    });
    await page.goto('/');
    await page.locator('#skills').evaluate((section) => {
      section.scrollIntoView({ behavior: 'instant' });
    });
    const running = () =>
      page.evaluate(
        () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
      );
    await expect.poll(running).toBe(0);

    // The packet follows the scroll position for some frames, and then the loop has to stop.
    const frames = () => page.evaluate(() => document.documentElement.dataset['frames']);
    const sleeps = async () => {
      const before = await frames();
      await page.waitForTimeout(500);
      return (await frames()) === before;
    };
    await expect.poll(sleeps).toBe(true);
  });
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves and nothing is hidden', async ({ page }) => {
    await page.goto('/');

    await scrollThrough(page, async () => {
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });

    const hidden = await page.locator('main :is(h1, h2, h3, p, li, dt, a)').evaluateAll((all) =>
      all
        // The details of a closed card are opened with its plus button.
        // Messages of the contact form are hidden until there is something to say.
        .filter((element) => !element.closest('[aria-hidden], .details, [hidden]'))
        .filter((element) => !element.checkVisibility({ opacityProperty: true }))
        .map(({ textContent }) => textContent),
    );
    expect(hidden).toEqual([]);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const width of [1440, 360]) {
    test(`shows every section and every project detail at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      for (const heading of await page.getByRole('heading', { level: 2 }).all()) {
        await expect(heading).toBeVisible();
      }
      await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
      await expect(page.getByRole('main').getByText('Built with')).toHaveCount(4);
      for (const details of await page.getByRole('main').getByText('Built with').all()) {
        await expect(details).toBeVisible();
      }
      await expect(page.getByRole('button', { name: /Quick look/ })).toHaveCount(0);
    });
  }
});
