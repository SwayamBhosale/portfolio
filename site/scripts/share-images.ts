/**
 * Makes the sharing image and the icons in public/, and the architecture picture of the project
 * "This portfolio", from the site's own drawings. Run it with `npm run share-images` after the
 * name, the tagline or the drawings change.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { dev } from 'astro';

const publicFile = (name: string) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

const server = await dev({ devToolbar: { enabled: false }, server: { port: 4331 } });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(`http://localhost:${server.address.port}/styleguide/share`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#share').screenshot({ path: publicFile('share.png') });

  const architecture = page.locator('#architecture');
  // One and a half times as large, so that it stays sharp on a phone and in the viewer.
  await architecture.evaluate((svg) => {
    svg.setAttribute('width', '2025');
    svg.setAttribute('height', '1185');
    svg.setAttribute('style', 'max-width: none');
  });
  await architecture.screenshot({
    path: fileURLToPath(
      new URL('../src/assets/projects/portfolio-architecture.png', import.meta.url),
    ),
  });

  const icon = page.locator('#icon');
  for (const [name, size] of [
    ['apple-touch-icon.png', 180],
    ['favicon.png', 96],
  ] as const) {
    await icon.evaluate((svg, width) => {
      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(width));
    }, size);
    await icon.screenshot({ path: publicFile(name) });
  }

  // A file on its own knows neither the colour tokens nor the classes of the page.
  const markup = await icon.evaluate((svg) => {
    const styles = getComputedStyle(document.documentElement);
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
      for (const { name } of [...element.attributes]) {
        if (
          /^(class|id|aria-hidden|data-.*|width|height)$/.test(name) &&
          element.tagName !== 'rect'
        ) {
          element.removeAttribute(name);
        }
      }
    }
    return new XMLSerializer()
      .serializeToString(svg)
      .replace(/var\((--[\w-]+)\)/g, (_, token: string) => styles.getPropertyValue(token).trim())
      .replace(/\s*\n\s*/g, '');
  });
  await writeFile(publicFile('favicon.svg'), `${markup}\n`);
} finally {
  await browser.close();
  await server.stop();
}
