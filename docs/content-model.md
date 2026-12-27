# Content model

All text about Swayam comes from one content document. Every source returns the same document, so pages do not know where it came from.

```mermaid
flowchart LR
  setting[CONTENT_SOURCE] --> choose{Source}
  choose -->|local| file[content/portfolio.json]
  choose -->|salesforce| org[Salesforce, from Day 5]
  file --> check[Schema check]
  org --> check
  check -->|valid| pages[Pages]
  check -->|not valid| stop[Build stops and names the field]
```

The code is in `site/src/content-source/`: `sources.ts` reads, `schema.ts` checks, `content.ts` prepares and `index.ts` is what pages use.

## Choosing a source

Set `CONTENT_SOURCE` in the environment or in `site/.env`. Empty means `local`. An unknown name stops the build, because a silent fallback could publish old content. `salesforce` gives a "not built yet" error until Day 5.

## Objects

Each list matches one planned Salesforce object, and field names match in a different style: `lookingFor` becomes `Looking_For__c`.

| In the document | Salesforce object | Required | Optional |
| --- | --- | --- | --- |
| `candidate` | `Candidate__c` | name, role, tagline, pageTitle, headline, intro, location, email, aboutHeading, contactHeading, contactText, badges, points, superbadges, trails, statsDate | pageDescription, lookingFor, experience, linkedinUrl, githubUrl, trailblazerUrl, resumeUrl, about, personalDetail, rank |
| `experience` | `Experience__c` | type, title, organisation | startDate, endDate, isCurrent, highlights |
| `credentials` | `Credential__c` | name, type | issuedDate, verifyUrl, imageKey |
| `skills` | `Skill__c` | type and name, then description and iconKey for a Strength, or tools for a Tools row | |
| `projects` | `Project__c` | slug, title, summary, imageKey | Everything else on a project page |
| `decisions` | `Decision__c` | project, question, choice, reason | options, cost, effect |
| `projectItems` | `Project_Item__c` | project, type, text, then imageKey for a picture or caption for a Detail | caption, and imageKey for a Step |

- **Children:** a decision or item names its project by `slug`. In Salesforce this is a master-detail or lookup field, with the slug as the external ID.
- **Order:** the order in the document is the order on the page. In Salesforce this is `Sort_Order__c`.
- **Dates:** `2025`, `2025-12` and `2025-11-24` are all valid, and the page shows only what is known. A Salesforce date field always needs a day, so these are text fields with a validation rule.
- **Lists of text:** in Salesforce these are long text fields with one entry on each line.
- **Image keys:** each key names a file in this repository, so a new image needs a commit.

## Project pages

One template builds every project page. A section with nothing real in it is left out, and so is its link in the section navigation.

| Section | Shown when there is |
| --- | --- |
| In short | `problemSummary` or `result` |
| The problem | `situation`, `audience`, `impact`, `challenge` or a Goal |
| My part | an item of the type My work or Others' work |
| Decisions | a decision |
| How it works | a Step, a Detail, `failureHandling` or `testing` |
| Screens | a Screen, or a Before screen with its After screen |
| Results | both `resultBefore` and `resultAfter`, a Delivered item, or `limitation` |
| What I learned | one of the three `lesson` fields |

What the text of an item means depends on its type:

| Type | `text` | `caption` | `imageKey` |
| --- | --- | --- | --- |
| Step | Name of the step | What happens there | A drawing: `website`, `check`, `salesforce` or `document` |
| Detail | Heading | The text that opens below it, required | Not used |
| Screen, Before screen, After screen | Description for people who cannot see the picture | Line below the picture | Required |
| All others | The text | Not used | Not used |

To add a screenshot, save it as `site/src/assets/projects/<image key>.png` and add an item with that key. A key without a file stops the build. A project has one Before screen and one After screen, or neither, and both should have the same size.

## Limits on the home page

- The trail has three places for superbadges. It shows the newest three, and the text says how many there are in total.
- The hero underlines the word "connect". A headline without that word has no underline.
- The project colours repeat after the third project.

## Unfinished content

Empty text, `SKIP`, `[FILL: ...]`, `[YOUR ...]` and text that is only a note in square brackets all count as missing.

| Where | What happens |
| --- | --- |
| Optional field | Its part of the page is hidden |
| Entry in a list of text | The entry is left out |
| Required field | The build stops and names the field |

An unknown field name also stops the build. Otherwise a misspelt optional field would hide content without anyone noticing.

`showOnSite: false` keeps a whole record off the site. It does not make the record private, because the file is in the repository. Never put client names or internal details in it.
