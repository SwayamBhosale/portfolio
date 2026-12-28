# Testing

## Automatic checks

Run everything from `site/` with `npm run check`. The first time, also run `npx playwright install chromium`.

| Command | What it proves |
| --- | --- |
| `npm run lint` | The code follows the lint rules and is formatted |
| `npm run typecheck` | TypeScript and Astro files have no type errors |
| `npm run test` | The content file is valid, content rules, dates and navigation work, and the Salesforce source and import handle failures |
| `npm run build` | The site can be built for production |
| `npm run test:e2e` | The built pages work in a real browser |

The browser tests use two builds: the production site, and the same site with the internal styleguide. `e2e/server.ts` serves both with the headers and redirects of `vercel.json`, so the tests run under the same rules as production.

- **Pages** are tested at 1440 px and 360 px. On every page the tests check the status code, title, main heading, WCAG 2.2 AA rules, sideways scrolling, and the canonical link and description. Only the 404 page may ask search engines not to index it. The tests also check the sharing image, the sitemap and `robots.txt`, keyboard use of the 404 page and the home page without JavaScript.
- **Components** are tested in the styleguide at 1440, 1024, 390 and 360 px, for WCAG 2.2 AA rules and sideways scrolling. The tests also check that empty fields are hidden, that badge images and fonts load, and that quick look works with a keyboard.
- **Home page** tests cover:
  - Content: no placeholder, no dead link, and badges that are not stretched.
  - Layout: WCAG 2.2 AA rules and sideways scrolling on both sides of every breakpoint, from 360 to 1920 px.
  - Behaviour: the plus buttons with a keyboard, the length of the opening, and the wire.
  - Still states: reduced motion shows everything and moves nothing, and so does the page without JavaScript. No frames are drawn while nothing moves.
- **Project page** tests use the sample project, which has every section. They cover the section links, the screenshot viewer and the comparison with keyboard and touch, and the page without JavaScript. They also check that a real project shows no empty section.
- **Transition** tests check that only the opened card moves into its page, and that nothing moves with reduced motion.
- **Site** tests follow every link and anchor inside the site, load the pages under the content security policy, check the security headers, and search the build for placeholders, private files and secrets.
- **Navigation** tests cover the current section in the header, and the phone menu: focus stays out of the page behind it, Escape and the button close it, focus returns, and links work. They also cover the header without JavaScript.

An automatic accessibility check finds only some problems. Keyboard, zoom and screen reader checks are also done by hand on Day 7.

## Apex tests

The automatic checks on GitHub have no access to the org, so Apex tests run with every deployment. The command is in `docs/salesforce-setup.md`, and a failed test cancels the deployment.

- **Content API:** visible and hidden records, the details of a hidden project, order, an empty org, a user without access, and proof that the integration user cannot change anything.
- **Publish:** Vercel accepts, refuses or cannot be reached, one build for several requests, a time that cannot be saved, and the hook address never appears in a message.

## Lighthouse

Measured on 27 December 2026 with Lighthouse 13.9.1 in mobile mode, on the production build served by `e2e/server.ts` on a laptop. Each value is the median of three runs.

| Page | Performance | Accessibility | Best practices | SEO | Largest paint | Blocking time | Layout shift | Download |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home | 100 | 100 | 100 | 100 | 1.1 s | 0 ms | 0 | 182 KB |
| Salesforce and Zendesk integration | 100 | 100 | 100 | 100 | 0.9 s | 0 ms | 0 | 99 KB |

Before the hero badge was made smaller, the home page downloaded 211 KB. Its scores were the same. Production adds real network distance, so measure it again after each release.

## Launch checks

| Check | Result |
| --- | --- |
| Search the build for `[FILL`, `[YOUR`, `TODO`, private files and secrets | Nothing found. A test repeats this |
| Links inside the site | All work. A test repeats this |
| GitHub and Trailblazer links | Both answer with 200 |
| LinkedIn link | LinkedIn blocks automatic requests, so it is checked by hand |

## Known limits

- Chromium sometimes stops a smooth scroll that begins just after a page has loaded. It also happens on a page without scripts, and a second click works. The test of the section links therefore runs without smooth scrolling.
- `npm audit` reports issues in `svgo` and the packages it uses. Astro uses it to process SVG files during a build. It reads only files from this repository and is not sent to visitors. The only fix offered is a downgrade to Astro 5, so it is checked again on Day 7.
- Browser tests use Chromium only until Day 7, when Firefox and WebKit are added.
