# Portfolio

The source of my portfolio website. I am Swayam Bhosale, a Salesforce Developer in Nashik, India.

**Live site:** <https://swayambhosale.vercel.app>

It is a static site whose content lives in Salesforce:

1. I edit a record in Salesforce and click Publish.
2. Salesforce calls a deploy hook on Vercel.
3. Vercel rebuilds the site with the new content.

Visitors only ever load static pages. Their browsers never call Salesforce.

## Layout

| Folder | Contents |
| --- | --- |
| `site/` | The website, built with Astro and TypeScript |
| `salesforce/` | The Salesforce DX project: data model, content API and Publish action |
| `docs/` | Requirements, architecture, decisions and plan |

## Run it locally

Use the Node version in `site/.nvmrc`.

```bash
cd site
npm install
npm run dev
```

Local work uses the content in `site/content/portfolio.json`, a backup of what is in Salesforce. While the site runs locally, all components can be seen at `/styleguide` and a sample project with every section at `/styleguide/project`.

`npm run check` runs every check that a pull request must pass. See [docs/testing.md](docs/testing.md).

More detail: [Salesforce setup](docs/salesforce-setup.md), [content model](docs/content-model.md) and [design system](docs/design-system.md).

## Status

The live site reads its content from Salesforce. Next come the contact form and the assistant.
