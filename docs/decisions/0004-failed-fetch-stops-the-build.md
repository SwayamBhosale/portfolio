# 4. A failed content fetch stops the build

- Status: accepted
- Date: 2026-12-23

## Context

A production build depends on Salesforce. The request can fail, or it can return content that is incomplete or not valid.

## Options

1. **Publish what is available.** The build passes, but the live site could lose a section without anyone noticing.
2. **Use the backup file.** The build passes, but the site shows old content while Salesforce says it was published.
3. **Stop the build.** Nothing changes on the live site, and the failure is visible.

## Decision

Option 3 for production. The build retries briefly, then fails with a message that says what went wrong. Previews and local work may use the local file, because nobody relies on them for current content.

## Consequences

- The last good site stays online, because a failed build never replaces it. This is proved with a deliberately broken build on Day 5.
- Code changes cannot be released while Salesforce is unavailable. Rolling back to an earlier deployment still works.
- Swayam must notice a failed build, so the runbook explains where to look.
