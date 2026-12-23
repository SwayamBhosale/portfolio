# 3. Rebuild on publish instead of calling Salesforce live

- Status: accepted
- Date: 2026-12-23

## Context

Content is edited in Salesforce. The site can read it on every visit, or once when it changes. The content changes a few times a month.

## Options

1. **Read on every visit.** Changes appear at once. Every visit uses API allowance, waits for Salesforce and fails when Salesforce fails.
2. **Read on a schedule.** Simple, but changes appear late and most builds do nothing.
3. **Rebuild when Swayam clicks Publish.** Changes appear after one build, and visitors never wait for Salesforce.

## Decision

Option 3. Salesforce calls a Vercel deploy hook when Publish is clicked.

## Consequences

- API use depends on how often content is published, not on how many people visit.
- Several records can be edited and published together.
- A change takes as long as a build to appear. That is acceptable for this content.
- The deploy hook address needs no password, so the address itself must be kept secret.
