# 2. Build the site with Astro

- Status: accepted
- Date: 2026-12-23

## Context

The site is mostly text and illustrations, with a few interactive parts. It must be readable without JavaScript and score well on a mid-range phone.

## Options

1. **Next.js.** Very common, and strong for applications. It sends a React runtime to the browser, which this site does not need.
2. **Plain HTML, CSS and JavaScript.** No tools to maintain, but no components, no typed content and repeated code on every project page.
3. **Astro.** Components and typed content during the build, plain HTML in the browser. JavaScript is added only where a page asks for it.

## Decision

Option 3, with strict TypeScript and no UI framework.

## Consequences

- Pages are small by default, so speed does not depend on later optimisation.
- Interactive parts are small TypeScript modules written by hand, so keyboard and focus behaviour must be tested.
- Contact and assistant endpoints can live in the same project by adding the Vercel adapter on Day 6.
- TypeScript stays on version 6.0 until the Astro checker and the lint tools support version 7.
