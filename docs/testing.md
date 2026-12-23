# Testing

## Automatic checks

Run everything from `site/` with `npm run check`. The first time, also run `npx playwright install chromium`.

| Command | What it proves |
| --- | --- |
| `npm run lint` | The code follows the lint rules and is formatted |
| `npm run typecheck` | TypeScript and Astro files have no type errors |
| `npm run test` | Small functions return the right results |
| `npm run build` | The site can be built for production |
| `npm run test:e2e` | The built pages work in a real browser |

The browser tests run at 1440 px and 360 px. On every page they check the status code, title, main heading, WCAG 2.2 AA rules, sideways scrolling and the request not to index the site. They also check keyboard use of the 404 page and the home page without JavaScript.

An automatic accessibility check finds only some problems. Keyboard, zoom and screen reader checks are also done by hand on Day 7.

## Known limits

- `npm audit` reports issues in `svgo` and the packages it uses. Astro uses it to process SVG files during a build. It reads only files from this repository and is not sent to visitors. The only fix offered is a downgrade to Astro 5, so it is checked again on Day 7.
- Browser tests use Chromium only until Day 7, when Firefox and WebKit are added.
