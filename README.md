# Portfolio

The source of my portfolio website. I am Swayam Bhosale, a Salesforce Developer in Nashik, India.

**Live site:** <https://swayambhosale.vercel.app>

![The home page on a wide screen](docs/images/home.png)

## What it is

A fast, static website with Salesforce behind it:

- **Content** is edited as records in Salesforce. A click on Publish rebuilds the site.
- **The contact form** publishes a platform event. A flow saves the message as a record and emails it to me.
- **The assistant** is an Agentforce agent that answers questions about my work from the public facts only.

The pages stay online when Salesforce does not. The form and the assistant can each be switched off, and the site is complete without them.

| On a phone | A project page |
| --- | --- |
| <img src="docs/images/home-phone.png" alt="The home page on a phone" width="240"> | <img src="docs/images/project.png" alt="The page of the project This portfolio" width="560"> |

## Architecture

![The browser talks only to Vercel. Vercel reads content from Salesforce during a build, and its endpoints pass on messages and questions.](site/src/assets/projects/portfolio-architecture.png)

No arrow leads from the browser to Salesforce. That is the main rule of the design. [docs/architecture.md](docs/architecture.md) describes each flow, the trust boundaries, and what a visitor sees when a part fails.

| Folder | Contents |
| --- | --- |
| `site/` | The website and its server endpoints, built with Astro and TypeScript |
| `salesforce/` | The Salesforce DX project: data model, content API, Publish action, contact flow and agent |
| `docs/` | Requirements, architecture, decisions, setup, tests and runbook |

## Run it locally

Use the Node version in `site/.nvmrc`. Salesforce is not needed.

```bash
cd site
npm install
npm run dev
```

The site then uses the content in `site/content/portfolio.json`, a backup of what is in Salesforce. All components can be seen at `/styleguide`, and a sample project with every section at `/styleguide/project`.

To read from Salesforce, or to try the form and the assistant, copy `site/.env.example` to `site/.env` and follow [docs/salesforce-setup.md](docs/salesforce-setup.md).

## Tests

```bash
cd site
npx playwright install chromium firefox webkit   # only the first time
npm run check
```

This runs the linter, the type check, the unit tests, a production build and the browser tests, as every pull request does. The browser tests run in Chromium, Firefox and WebKit. They cover screens from 1920 to 360 px, the keyboard, zoom, reduced motion, slow connections, pages without JavaScript, accessibility, and failures of the form and the assistant. Apex tests run when the Salesforce project is deployed.

[docs/testing.md](docs/testing.md) has the result of every requirement for version 2.0.0, the Lighthouse scores and the known limits.

## Design decisions

| Decision | Reason |
| --- | --- |
| [A static site, with Salesforce as the backend](docs/decisions/0001-static-site-with-salesforce-backend.md) | Pages load fast and do not depend on Salesforce being available |
| [Astro](docs/decisions/0002-astro.md) | Pages are plain HTML, and scripts are added only where they are needed |
| [Rebuild on publish](docs/decisions/0003-rebuild-on-publish.md) | Visitors never wait for Salesforce, and never use up its limits |
| [A failed content fetch stops the build](docs/decisions/0004-failed-fetch-stops-the-build.md) | The last good site stays online instead of an empty one |

## More

- [Runbook](docs/runbook.md): publish, roll back, replace a secret, restore the Salesforce org, and the monthly checklist
- [Content model](docs/content-model.md) and [design system](docs/design-system.md)
- [Requirements](docs/requirements.md) and [plan](docs/plan.md)
