import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';
import { nextControl } from './keyboard';

const site = 'https://swayambhosale.vercel.app';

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

    test('tells search engines the right thing', async ({ page }) => {
      await page.goto(path);
      const canonical = page.locator('link[rel="canonical"]');

      if (status === 200) {
        await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
        await expect(canonical).toHaveAttribute('href', `${site}${path}`);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{50,}/);
      } else {
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
        await expect(canonical).toHaveCount(0);
      }
    });
  });
}

test('the 404 page leads back to the home page with the keyboard', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');

  await page.keyboard.press(nextControl(page));
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press(nextControl(page));
  await expect(page.getByRole('link', { name: 'Go to the home page' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/');
});

test('sharing previews have a picture of the promised size', async ({ page, request }) => {
  await page.goto('/projects/government-form-filling');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe(`${site}/share.png`);

  const file = await (await request.get('/share.png')).body();
  // A PNG file has its width and height at bytes 16 and 20.
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('the sitemap lists every page and robots.txt leads to it', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(`${site}/sitemap.xml`);

  const sitemap = await (await request.get('/sitemap.xml')).text();
  const addresses = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address ?? '');
  expect(addresses).toHaveLength(5);
  for (const address of addresses) {
    const response = await request.get(address.replace(site, ''), { maxRedirects: 0 });
    expect(response.status(), address).toBe(200);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the home page is readable', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText("I'm a Salesforce developer")).toBeVisible();
  });
});
