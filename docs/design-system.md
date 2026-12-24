# Design system

The building blocks of the site. To see them all, run `npm run dev` in `site/` and open `/styleguide`.

The styleguide is internal. It lives outside `src/pages` and is added only in development or when a build sets `STYLEGUIDE=true`, as the browser tests do. A test proves that a production build does not contain it.

## Where things are

| Folder in `site/src/` | Contents |
| --- | --- |
| `styles/tokens.css` | Every colour, size, space, radius, border, layer, easing and duration |
| `styles/fonts.css` | The two fonts and their fallbacks |
| `components/` | Shared interface parts |
| `components/illustrations/` | The drawings |
| `scripts/` | Small browser modules: phone menu, active section, quick look |
| `styleguide/` | The internal page and its sample text |

## Rules

- Use tokens, not raw values, for colour and motion.
- Orange is for fills and accents. It is too light for small text on a light surface.
- Put the class `on-navy` on a dark surface. It switches text, links and focus rings to light.
- Give a component its text through props. Text that describes Swayam comes from the content document.
- Motion is off when a visitor asks for reduced motion.

## Fonts

Source Serif 4 is for headings and Libre Franklin is for everything else. Both are served from the site, so no visitor data goes to a font service. The two files a page needs first are 78 KB together. The italic is loaded only where it is used.

Until they arrive, a font from the device is shown, resized to take the same space. The sizes were measured in Chromium with the site's own text. With the fonts delayed by 1.5 seconds, the layout shift score of the styleguide was 0.0006 or less at 1440, 1024, 390 and 360 px. Some lines far down the page still wrap differently on a phone, because no fallback matches every letter.

## Illustrations

- `Drawing` is the only frame for a drawing. It hides the art from screen readers, so anything a drawing says must also be in text.
- The kingfisher, cloud and packet are drawn once and reused. No drawing has an `id`, so the same drawing can appear many times on a page.
- The hills, pole, wire and cloud share one 1440 by 900 scene, so they can be stacked without positioning.
- Class names such as `kingfisher-wing` and `cloud-row` mark the parts that will move.

## Phone menu

The menu is a modal `<dialog>`. The browser keeps focus out of the page behind it, closes it on Escape and returns focus to the button. Writing that by hand is a common source of accessibility bugs. The header bar is repeated inside the dialog, because the page behind it cannot be used.

Without JavaScript there is no menu button. The header shows its links in rows instead, and project cards show all their details.

## Current section

The header marks the last section whose top is above a line 200 px from the top of the screen. At the end of the page it always marks the last section. On a very tall screen the page can end before a late section reaches the top, so the last section is marked although the link was for an earlier one.

## Trailhead artwork

Four earned badges are shown with their original files, unaltered. A page that shows a badge must pass `badgeNotice` to the layout. The Trailhead mascot, the rank patch and the Legend banner are not used, so rank and status are shown as text.

## Differences from the design

| Design | Site | Reason |
| --- | --- | --- |
| Dashed boxes with placeholder text | Hidden until there is real content | No placeholder may be public |
| The current section is found at 45% of the screen height | Found 200 px from the top | A short section was skipped, and the one after it was marked |
| Mascot, rank patch and Legend banner | Kingfisher and text | Salesforce brand rules |
| No tags | A small `Tag` component | Added for lists of tools. It uses only existing tokens |

The header changes to the phone menu at 1000 px, as in the design, not at the 1180 px tablet limit.
