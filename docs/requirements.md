# Requirements

Each requirement has an ID. On Day 7 every ID is tested and marked as passed or as a known limit.

## Goal

Help Swayam Bhosale get a full-time Salesforce Developer role, open to remote. The site must show what he has built and how he makes decisions, and it must be a working example of his Salesforce skills.

## Audience

| Reader | Situation | What they need |
| --- | --- | --- |
| Recruiter | Scans many profiles, often on a phone, for about a minute | Role, location, experience, certifications, résumé and a way to make contact |
| Salesforce hiring manager | Decides who to interview | Evidence of real work, the reasoning behind it and its limits |
| Interviewer | Prepares questions | Project detail, the source code and the design decisions |
| Swayam | Owns and maintains the site | To update content without changing code |

## User stories

### US-1 Scan the profile

As a recruiter, I want the main facts quickly, so that I can decide whether to continue.

- Name, role and what Swayam does are visible on a phone without scrolling.
- Location, experience and the kind of role wanted are on the home page.
- The résumé is one click away from the home page.

### US-2 Check the certifications

As a recruiter, I want to verify certifications, so that I can trust them.

- Certifications and Trailhead numbers show the date they were correct.
- There is a link to the public Trailblazer profile.

### US-3 Judge a project

As a hiring manager, I want to read how a project was done, so that I can judge the thinking behind it.

- Every published project has its own web address.
- A project page explains the problem, Swayam's own part, at least one decision, how it works and the result.
- A section without real content is hidden. No placeholder text is ever visible.

### US-4 Get in touch

As a hiring manager, I want to send a message, so that I can start a conversation.

- The form works with a keyboard and a screen reader, and explains each error next to its field.
- The visitor sees whether the message was sent.
- If sending fails, the typed text is kept and an email address is shown.

### US-5 Ask a question

As an interviewer, I want to ask about Swayam's work, so that I get a quick answer.

- The assistant answers only from public portfolio facts and says when it does not know.
- The page states that answers come from an AI assistant and may be wrong.
- The site is complete when the assistant is switched off or unavailable.

### US-6 Update the content

As the owner, I want to edit records in Salesforce and click Publish, so that I can update the site without a developer.

- A changed record appears on the live site after one click and one build.
- If the build cannot read valid content, the live site does not change and the build log says why.

### US-7 Read in my own way

As a visitor with different needs, I want the site to work with my settings.

- All content is readable without JavaScript.
- With reduced motion turned on, nothing moves and nothing is hidden.
- Everything works with a keyboard, and focus is always visible.

## Functional requirements

| ID | Requirement | Story | Day |
| --- | --- | --- | --- |
| F-01 | Home page with hero, projects, experience, certifications, skills, about and contact | US-1, US-2 | 3 |
| F-02 | One page for each published project, made from one template | US-3 | 4 |
| F-03 | Résumé, LinkedIn, GitHub and Trailblazer links | US-1, US-2 | 3 |
| F-04 | Fields without real content are hidden | US-3 | 2 |
| F-05 | A helpful page for addresses that do not exist | US-1 | 1 |
| F-06 | Content is edited in Salesforce and read once per build | US-6 | 5 |
| F-07 | A Publish button in Salesforce starts a build | US-6 | 5 |
| F-08 | A build fails when content cannot be read or is not valid | US-6 | 5 |
| F-09 | A contact form that publishes a Salesforce platform event | US-4 | 6 |
| F-10 | A contact message is saved as a record and sent by email | US-4 | 6 |
| F-11 | An Agentforce assistant that uses public facts only | US-5 | 6 |
| F-12 | A switch that turns the assistant off | US-5 | 6 |
| F-13 | Titles, descriptions, sharing image, sitemap and structured data | US-1 | 4 |

## Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| N-01 | Performance | Lighthouse mobile score of 90 or more for performance |
| N-02 | Quality | Lighthouse mobile score of 95 or more for accessibility, best practices and SEO |
| N-03 | Stability | No layout shift caused by fonts or images |
| N-04 | Accessibility | WCAG 2.2 level AA, with one `h1` on each page |
| N-05 | Screen sizes | Works from 360 px. Phone layout to 760 px, tablet to 1180 px, desktop above that |
| N-06 | Browsers | Current Chromium, Firefox and WebKit |
| N-07 | Resilience | Core content works without JavaScript and while Salesforce is unavailable |
| N-08 | Secrets | No secret in git, in logs or in anything sent to a browser |
| N-09 | Access | The Salesforce integration user has the least access that works |
| N-10 | Endpoints | Server endpoints check input, size and origin, set timeouts and return generic errors |
| N-11 | Privacy | No client names, customer data or internal employer details are published |
| N-12 | Delivery | Every change to `main` goes through a pull request and passes the automatic checks |
| N-13 | Honesty | Every statement on the site is a fact confirmed by Swayam |

## Out of scope

- A blog, comments, visitor accounts or a second language
- A dark theme
- Live Salesforce data in the visitor's browser
- Uploading images through Salesforce. A new image needs a commit
- An assistant that can create, change or delete data
- Analytics and advertising cookies
