# Portfolio

The source of my portfolio website. I am Swayam Bhosale, a Salesforce Developer in Nashik, India.

**Live site:** <https://swayambhosale.vercel.app>

The plan is a static site whose content lives in Salesforce:

1. I edit a record in Salesforce and click Publish.
2. Salesforce calls a deploy hook on Vercel.
3. Vercel rebuilds the site with the new content.

Visitors only ever load static pages. Their browsers never call Salesforce.

## Layout

| Folder | Contents |
| --- | --- |
| `site/` | The website, built with Astro and TypeScript |
| `salesforce/` | The Salesforce DX project (added on Day 5) |
| `docs/` | Requirements, architecture, decisions and plan |

## Run it locally

Use the Node version in `site/.nvmrc`.

```bash
cd site
npm install
npm run dev
```

Content comes from `site/content/portfolio.json`. While the site runs locally, all components can be seen at `/styleguide` and a sample project with every section at `/styleguide/project`.

`npm run check` runs every check that a pull request must pass. See [docs/testing.md](docs/testing.md).

More detail: [design system](docs/design-system.md) and [content model](docs/content-model.md).

## Status

Version 1 has the complete site with content from a file in this repository. Next, the content moves to Salesforce.
