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
| `components/home/` | The sections of the home page |
| `scripts/` | Small browser modules: menu, header, quick look, opening and motion |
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

## Motion

Everything is visible in the HTML. Motion plays on top of it, so a script that fails or never loads hides nothing. The exception is a closed project card on a desktop, whose details open with the plus button.

| Module in `scripts/` | Job |
| --- | --- |
| `frame-loop.ts` | The only animation loop. It sleeps when nothing needs a frame, and the browser stops it in a hidden tab |
| `on-screen.ts` | The only observer. It says when an element enters or leaves the screen |
| `motion.ts` | The entrances, and the check for reduced motion |
| `home-motion.ts` | Entrances, card scenes, the walking kingfisher and the delivery at the end |
| `page-wire.ts` | The packet on the right edge and the knot of each section |
| `opening.ts` | Shortens the opening on a return visit and skips it on scroll or a key press |
| `pointer.ts` | Leaning buttons and the "Open" label, only with a mouse |

- To give an element an entrance, add `data-enter` with `rise`, `words`, `plank`, `count` or `swing`.
- To pause an animated drawing while it is off screen, add `data-scene` to it.
- The opening is CSS, so it starts without waiting for a script. The headline, intro and buttons move but are readable from the first frame.
- A visitor who has seen the opening is remembered in `localStorage` under `opening-seen`. It holds no personal data.
- With reduced motion nothing plays. Numbers show their final value and the packet jumps to its place.

## Photo and résumé

Both are left out until their files are ready.

- **Photo:** save it as `site/src/assets/photo.jpg`. The frame then appears in the about section, and the build makes smaller versions of it.
- **Résumé:** save it as `site/public/resume.pdf` and set `resumeUrl` to `/resume.pdf` in the content. The links then appear in the header, menu, hero, record card and contact section.

## Trailhead artwork

Four earned badges are shown with their original files, unaltered. A page that shows a badge must pass `badgeNotice` to the layout. The Trailhead mascot, the rank patch and the Legend banner are not used, so rank and status are shown as text.

## Differences from the design

| Design | Site | Reason |
| --- | --- | --- |
| Dashed boxes with placeholder text | Hidden until there is real content | No placeholder may be public |
| The current section is found at 45% of the screen height | Found 200 px from the top | A short section was skipped, and the one after it was marked |
| Mascot, rank patch and Legend banner | Kingfisher and text | Salesforce brand rules |
| The headline and intro start hidden | They move but can be read at once | The main text must never wait for an animation |
| Badges pop in and turn on hover | They rise and fade in, without scaling or turning | Salesforce allows its badges only unaltered |
| A legend about the three Agentblazer levels | "Trailhead status" | The sentence is not in the confirmed facts |
| Photo beside the about text | Heading and text side by side until there is a photo | No placeholder may be public |
| The page ends at the postbox | A trademark notice below it, with a line for the postbox to stand on | The notice is required wherever badges are shown |
| No tags | A small `Tag` component | Added for lists of tools. It uses only existing tokens |

The header changes to the phone menu at 1000 px, as in the design, not at the 1180 px tablet limit.
