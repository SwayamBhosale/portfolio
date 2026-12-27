import { expect, test, type Page } from '@playwright/test';

/** Notes on each new page which parts the browser moves into it. */
async function watchTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', ({ viewTransition }) => {
      const page = document.documentElement;
      if (!viewTransition) page.dataset['moving'] = 'nothing';
      void viewTransition?.ready.then(() => {
        const moving = document
          .getAnimations()
          .map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? '')
          .filter((name) => name.startsWith('::view-transition-old(project-'));
        page.dataset['moving'] = [...new Set(moving)].join();
      });
    });
  });
}

const openProject = async (page: Page) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Automated government form filling' }).press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Automated government form filling',
  );
};

test('only the card that was opened grows into its page', async ({ page }) => {
  await watchTransitions(page);
  await openProject(page);

  await expect(page.locator('html')).toHaveAttribute(
    'data-moving',
    '::view-transition-old(project-colour)',
  );
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the page opens without a transition', async ({ page }) => {
    await watchTransitions(page);
    await openProject(page);

    await expect(page.locator('html')).toHaveAttribute('data-moving', 'nothing');
  });
});
