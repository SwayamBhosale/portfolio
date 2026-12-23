# Architecture

This describes the finished system. `docs/plan.md` shows the day each part is built.

## Components

| Component | Job | Lives in |
| --- | --- | --- |
| Website | Static pages built with Astro | `site/`, hosted on Vercel |
| Content source | Reads and validates content during a build | `site/` |
| Server endpoints | Pass contact messages and assistant questions to Salesforce | `site/`, run on Vercel |
| Salesforce org | Stores content, receives messages, runs the assistant | `salesforce/`, a Developer Edition org |
| Checks | Test every pull request and every change to `main` | `.github/`, run on GitHub Actions |

```mermaid
flowchart LR
  visitor[Visitor's browser]
  subgraph vercel[Vercel]
    pages[Static pages]
    api[Server endpoints]
    build[Site build]
  end
  subgraph sf[Salesforce org]
    records[Content records]
    event[Contact event]
    agent[Agentforce agent]
  end
  visitor -->|reads| pages
  visitor -->|sends a message or question| api
  build -->|creates| pages
  build -->|reads once per build| records
  api -->|publishes| event
  api -->|asks| agent
```

There is no arrow from the browser to Salesforce. That is the main rule of this design.

## Content flow

```mermaid
sequenceDiagram
  actor Owner as Swayam
  participant SF as Salesforce
  participant V as Vercel build
  participant Site as Live site
  Owner->>SF: Edits a record and clicks Publish
  SF->>V: Calls the deploy hook
  V->>SF: Signs in and asks for the content
  SF-->>V: Returns one JSON document
  V->>V: Checks the JSON against the schema
  alt Content is valid
    V->>Site: Replaces the live site
  else Content is missing or not valid
    V--xSite: Build fails, the live site stays as it is
  end
```

## Contact flow

```mermaid
sequenceDiagram
  actor Visitor
  participant API as Contact endpoint
  participant SF as Salesforce
  actor Owner as Swayam
  Visitor->>API: Sends the form
  API->>API: Checks origin, size and fields
  API->>SF: Publishes the contact event
  SF-->>API: Accepts the event
  API-->>Visitor: Shows that it was sent
  SF->>SF: A flow saves the message as a record
  SF->>Owner: Sends an email
```

The event separates receiving a message from handling it. The visitor does not wait for the record or the email.

## Assistant flow

```mermaid
sequenceDiagram
  actor Visitor
  participant API as Assistant endpoints
  participant Agent as Agentforce agent
  participant Action as Portfolio facts action
  Visitor->>API: Opens the chat
  API->>Agent: Starts a session
  API-->>Visitor: Returns a signed, short-lived reference
  Visitor->>API: Sends a question
  API->>Agent: Passes it on
  Agent->>Action: Asks for public facts
  Action-->>Agent: Returns public facts only
  Agent-->>API: Answers
  API-->>Visitor: Shows the answer as plain text
```

The browser never receives the Salesforce token or the real session ID.

## Trust boundaries

| Boundary | What crosses it | Protection |
| --- | --- | --- |
| Browser to endpoints | Text from anyone on the internet | Origin check, schema, length limits, rate limit, generic errors |
| Vercel to Salesforce | Content, messages and questions | OAuth client credentials, separate apps for content and assistant, least access |
| Salesforce to Vercel | The deploy hook address | Treated as a secret, because anyone who has it can start a build |
| Salesforce content to pages | Text that will be published | Only public fields are returned, then checked against a schema |
| Visitor text to the agent | Text that may try to change its instructions | One read-only action, so there is nothing harmful to trigger |
| Contributor to `main` | Code | Pull request, automatic checks, no force-push |

Secrets are kept in Vercel environment variables, Salesforce Setup and a local `.env` file that git ignores.

## When a part fails

| What fails | What the visitor sees | What Swayam sees |
| --- | --- | --- |
| Salesforce, while nobody is publishing | Nothing changes. The pages are static | Nothing |
| Salesforce or its credentials, during a build | The last good site | A failed build with a clear reason |
| Content that is not valid | The last good site | A failed build that names the field |
| The deploy hook | The last good site | An error on the Publish screen |
| The contact event | An error, their text kept, and an email address | An error in the endpoint log, without the message text |
| The contact flow, after the event is accepted | A success message | A flow error email. The message must be recovered from the event |
| The assistant, or its allowance runs out | The rest of the site and an email address | The assistant can be switched off |
| JavaScript in the browser | All content, without animation | Nothing |
| Vercel | The site is unavailable | An outage that can only be waited out |
