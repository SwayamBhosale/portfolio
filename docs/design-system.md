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
| `components/project/` | The project page and its parts |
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

## Project page

- **Section navigation:** links on a wire at the left edge. The packet moves from one knot to the next as the reader does. At 1260 px and below there is no room, so a line under the header shows the progress instead.
- **Screenshot viewer:** a modal `<dialog>`. The pictures sit in a strip that snaps to each one, so a swipe is the browser's own scrolling. The arrow keys, the buttons and Escape work too, and focus returns to the picture that was opened. Without JavaScript each picture is a link to its large version.
- **Comparison:** a range input lies over the two pictures, so mouse, touch and keyboard work without extra code. Without JavaScript both pictures are shown.
- To see every section, open `/styleguide/project`. It is a sample project and, like the styleguide, it is not in a production build.

## Contact form and assistant

- **Contact form:** a mistake is explained next to its field, and the first one gets the focus. The text stays until the message was accepted. Then the confirmation takes the place of the form, gets the focus, and the kingfisher delivers the packet to the postbox.
- **Assistant:** a button in the corner of the home page and the project pages opens a modal `<dialog>`, so the browser keeps the focus inside, closes it on Escape and returns the focus. On a phone it fills the screen. The footer has extra room at its end, so the button never covers text that cannot be scrolled away.
- While the answer is on its way, the packet travels along a wire. With reduced motion it rests, and a screen reader hears "Carrying your question." in both cases.
- Orange marks a mistake or a failure only as a border. The text is always navy.
- Both are left out of the page when they are turned off. See `docs/architecture.md`.

## Page transition

The colour of a project card grows into the top of its page. The browser moves between two normal pages, so there is no client router.

- One CSS rule in `global.css` turns transitions on. The colour, the text and the record card of a project page each have a `view-transition-name`, so the text can wait until the colour is large enough to hold it.
- `scripts/card-transition.ts` gives the card that was opened the same name as the colour, just before the browser leaves the home page. The other cards take no part.
- A browser without support opens the page as usual. Reduced motion turns the transition off.

The browser decides when the new page first appears, so the stylesheet with that rule must have arrived by then. On Vercel it is already in the browser's cache, because files with a hash in their name are cached for a year. `astro preview` does not cache, so the transition often does not play there.

## Sharing image and icons

`npm run share-images` draws `share.png` and the icons in `site/public/`, and the architecture picture of the project "This portfolio", from the site's own components. Run it again after the name, the tagline or a drawing changes.

## Photo and résumé

- **Photo:** save a portrait, at least 1000 px on the short side, as `site/src/assets/photo.jpg`. Until there is one, the kingfisher hangs in the frame.
- **Résumé:** `site/public/resume.pdf`. To change it, replace the file. The links in the header, menu, hero, record card and contact section appear while `resumeUrl` is set in the content. Search engines are asked not to index the file, because the current one shows a phone number. That rule is in `site/vercel.json`.

## Trailhead artwork

Four earned badges are shown unaltered. The hero uses smaller copies without loss of the same artwork, made during the build. A page that shows a badge must pass `badgeNotice` to the layout. The Trailhead mascot, the rank patch and the Legend banner are not used, so rank and status are shown as text.

## Differences from the design

| Design | Site | Reason |
| --- | --- | --- |
| Dashed boxes with placeholder text | Hidden until there is real content | No placeholder may be public |
| The current section is found at 45% of the screen height | Found 200 px from the top | A short section was skipped, and the one after it was marked |
| Mascot, rank patch and Legend banner | Kingfisher and text | Salesforce brand rules |
| The headline and intro start hidden | They move but can be read at once | The main text must never wait for an animation |
| Badges pop in and turn on hover | They rise and fade in, without scaling or turning | Salesforce allows its badges only unaltered |
| A legend about the three Agentblazer levels | "Trailhead status" | The sentence is not in the confirmed facts |
| The page ends at the postbox | A trademark notice below it, with a line for the postbox to stand on | The notice is required wherever badges are shown |
| "What happens, step by step" repeats the drawing of the steps in words | One list of steps with drawings | The same content twice helps nobody |
| The drawing on a project page moves, and a packet hops between the steps | Both are still | The motion sheet does not list them, and it decides about motion |
| "In short" is always shown | Shown when the problem or the result is known | Alone, what was built repeats the sentence above it |
| No tags | A small `Tag` component | Added for lists of tools. It uses only existing tokens |

The header changes to the phone menu at 1000 px, as in the design, not at the 1180 px tablet limit.
