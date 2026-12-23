# 1. Use a static site with Salesforce as the backend

- Status: accepted
- Date: 2026-12-23

## Context

The site must show Salesforce skills and also be fast, carefully designed and free to run. Salesforce can host public websites itself, with Experience Cloud.

## Options

1. **Experience Cloud site.** Everything is in one platform, and content is connected without extra work. Page weight, design and hosting are limited by the platform, and visitors depend on the org being available.
2. **Static site, content in Salesforce.** Full control over design and speed. It needs an integration that has to be built, secured and maintained.
3. **Static site, content in files.** The simplest choice, but it shows no Salesforce work and every change needs a commit.

## Decision

Option 2. Salesforce does what it is good at: data, permissions, automation and the agent. The website does what it is good at: loading quickly and looking right.

## Consequences

- The integration is itself an example of the work the site describes.
- Visitors do not depend on Salesforce to read the site.
- There are two platforms to maintain, and credentials between them to protect.
- A Developer Edition org can be deleted when nobody logs in for a long time. The metadata is kept in git, and the content is backed up to a file.
