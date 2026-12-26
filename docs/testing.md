# Testing

## Automatic checks

Run everything from `site/` with `npm run check`. The first time, also run `npx playwright install chromium`.

| Command | What it proves |
| --- | --- |
| `npm run lint` | The code follows the lint rules and is formatted |
| `npm run typecheck` | TypeScript and Astro files have no type errors |
| `npm run test` | The content file is valid, and content rules, dates and navigation work |
| `npm run build` | The site can be built for production |
| `npm run test:e2e` | The built pages work in a real browser |

The browser tests use two builds: the production site, and the same site with the internal styleguide.

- **Pages** are tested at 1440 px and 360 px. On every page the tests check the status code, title, main heading, WCAG 2.2 AA rules, sideways scrolling and the request not to index the site. They also check keyboard use of the 404 page and the home page without JavaScript.
- **Components** are tested in the styleguide at 1440, 1024, 390 and 360 px, for WCAG 2.2 AA rules and sideways scrolling. The tests also check that empty fields are hidden, that badge images and fonts load, and that quick look works with a keyboard.
- **Home page** tests cover:
  - Content: no placeholder, no dead link, and badges that are not stretched.
  - Layout: WCAG 2.2 AA rules and sideways scrolling on both sides of every breakpoint, from 360 to 1920 px.
  - Behaviour: the plus buttons with a keyboard, the length of the opening, and the wire.
  - Still states: reduced motion shows everything and moves nothing, and so does the page without JavaScript. No frames are drawn while nothing moves.
- **Navigation** tests cover the current section in the header, and the phone menu: focus stays out of the page behind it, Escape and the button close it, focus returns, and links work. They also cover the header without JavaScript.

An automatic accessibility check finds only some problems. Keyboard, zoom and screen reader checks are also done by hand on Day 7.

## Known limits

- `npm audit` reports issues in `svgo` and the packages it uses. Astro uses it to process SVG files during a build. It reads only files from this repository and is not sent to visitors. The only fix offered is a downgrade to Astro 5, so it is checked again on Day 7.
- Browser tests use Chromium only until Day 7, when Firefox and WebKit are added.
