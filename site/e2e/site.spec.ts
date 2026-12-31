import { readdir, readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { sampleProjectUrl, styleguideUrl } from '../playwright.config';

/** Follows every link from the home page and returns the pages and files of this site. */
async function crawl(page: Page): Promise<Map<string, Set<string>>> {
  const found = new Map([['/', new Set<string>()]]);
  for (const [path, anchors] of found) {
    if (/\.\w+$/.test(path)) continue;
    await page.goto(path);
    for (const id of await page.locator('[id]').evaluateAll((all) => all.map(({ id }) => id))) {
      anchors.add(id);
    }
    const links = await page
      .locator('a, link[rel*="icon"]')
      .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
    for (const link of links) {
      const url = new URL(link);
      if (url.origin === new URL(page.url()).origin && !found.has(url.pathname)) {
        found.set(url.pathname, new Set());
      }
    }
  }
  return found;
}

test('every link inside the site works', async ({ page, request }) => {
  const found = await crawl(page);
  expect([...found.keys()].filter((path) => path.startsWith('/projects/'))).toHaveLength(4);

  for (const path of found.keys()) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
  }
  for (const path of [...found.keys()].filter((path) => !/\.\w+$/.test(path))) {
    await page.goto(path);
    const links = await page
      .locator('a[href*="#"]')
      .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
    for (const link of links) {
      const { pathname, hash } = new URL(link);
      expect([...(found.get(pathname) ?? [])], `${link} on ${path}`).toContain(hash.slice(1));
    }
  }
});

test('every page works under the content security policy', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    // Firefox writes this itself when a test window is behind another one. The page opens as usual.
    if (message.text().includes('Skipped ViewTransition due to document being hidden')) return;
    problems.push(message.text());
  });
  page.on('pageerror', ({ message }) => problems.push(message));

  const addresses = ['/', '/projects/government-form-filling', styleguideUrl, sampleProjectUrl];
  for (const address of addresses) {
    const response = await page.goto(address);
    expect(response?.headers()['content-security-policy']).toContain("default-src 'none'");
    // Everything below the first screen loads when it comes near.
    await page.keyboard.press('End');
    await page.waitForLoadState('networkidle');
  }

  expect(problems).toEqual([]);
});

test('responses have the security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'strict-origin-when-cross-origin',
  });
  expect(headers['x-robots-tag']).toBeUndefined();

  // A browser shows a PDF inside a page of its own, which the policy could block.
  const resume = (await request.get('/resume.pdf')).headers();
  expect(resume['content-security-policy']).toBeUndefined();
  expect(resume['x-robots-tag']).toBe('noindex');
});

test('an address with a slash at the end leads to the one without', async ({ page }) => {
  await page.goto('/projects/government-form-filling/');

  await expect(page).toHaveURL('/projects/government-form-filling');
});

test('the build contains no placeholder, private file or secret', async () => {
  const files = await readdir('dist/client', { recursive: true });
  expect(
    files.filter((name) => /_private|\.env|\.map$|CONTENT\.md|styleguide|sample/i.test(name)),
  ).toEqual([]);

  const unwanted = [
    /\[(FILL|YOUR|TODO|TBD)|\bTODO\b|lorem ipsum|\bsample\b/i,
    // In capitals only, because "skip" is also the class of the link to the content.
    /\bSKIP\b/,
    /_private|BEGIN [A-Z ]*PRIVATE KEY|client_secret|api\.vercel\.com\/v1\/integrations\/deploy/i,
  ];
  for (const name of files.filter((name) => /\.(html|css|js|txt|xml|svg)$/.test(name))) {
    const text = await readFile(`dist/client/${name}`, 'utf8');
    for (const pattern of unwanted) expect(text.match(pattern)?.[0], name).toBeUndefined();
  }
});
