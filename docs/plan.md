# Delivery plan

Seven days, one branch and one pull request per day. If a day runs over, it is finished before the next one starts.

## The seven days

| Day | Branch | Work | Finished when |
| --- | --- | --- | --- |
| 1 | `day-1/foundation` | Requirements, architecture, plan, project scaffold, automatic checks, first deployment | An almost empty site is online and every push is checked |
| 2 | `day-2/design-system` | Design tokens, fonts, illustrations, shared components, typed content model | Every component can be seen on one internal page |
| 3 | `day-3/home-page` | Home page, then its motion | The page matches the design and works with a keyboard, without JavaScript and with reduced motion |
| 4 | `day-4/projects-and-launch` | Project pages, search and sharing details, security headers | Version 1.0.0 is public with local content |
| 5 | `day-5/salesforce-content` | Data model, permissions, content API, Publish button | A change in Salesforce reaches the live site |
| 6 | `day-6/contact-and-assistant` | Contact form, then the assistant | A test message arrives, and the site works with both turned off |
| 7 | `day-7/release` | Regression, browser, security and failure tests, runbook | Version 2.0.0 is live and every requirement has a result |

The order is deliberate. The site is useful to recruiters from Day 4, before it depends on Salesforce. If time runs short, the assistant moves to a later release.

## Risks

| Risk | Likelihood | Effect | How it is handled |
| --- | --- | --- | --- |
| Project details are not ready for Day 4 | High | Thin project pages | Missing sections are hidden. Writing starts on Day 1, not Day 4 |
| The employer does not allow some details | Medium | A project page is cut or removed | Ask before writing. Describe the kind of customer and never name one |
| Trailhead images may not be used | Medium | The certifications section needs other artwork | Checked on 23 December 2026. Earned badges are allowed unaltered with a notice. The mascot, rank patch and Legend banner are replaced by text and original illustrations |
| Animation slows phones or distracts readers | Medium | Missed speed and accessibility targets | Build each section without motion first. Animate only position and opacity |
| Salesforce sign-in setup takes longer than planned | Medium | Day 5 runs over | Version 1 already works with local content |
| The assistant gives wrong or unsafe answers | Medium | Damaged trust | One read-only action, a test set of 20 questions, a clear notice and an off switch |
| The assistant is not available in the org or uses up its allowance | Medium | No assistant | The site is complete without it |
| A secret is committed | Low | Someone else can use the org or start builds | Local commit hooks, review of every staged change, a history scan on Day 7 |
| The Developer Edition org is deleted after inactivity | Low | The content backend is lost | Monthly login, metadata in git, content backup in a file |
| Spam through the contact form | High | Noise and used allowance | Hidden trap field, origin check, limits and a firewall rule |
| New tool versions break the build | Low | Lost time | Exact versions in the lockfile and a pinned Node version |
