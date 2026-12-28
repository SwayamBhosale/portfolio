import type { ContentDocument } from './schema.ts';

/**
 * Turns the content document into Salesforce records and decides what an import has to do.
 *
 * A record is recognised by what it says, for example a credential by its name, and not by a stored
 * import key. So a record that was made by hand in Salesforce is found as well.
 */

type Value = string | number | boolean | null;
export type SalesforceRecord = Record<string, Value>;
export type ExistingRecord = SalesforceRecord & { Id: string };

interface ObjectImport {
  object: string;
  /** The fields that say which record it is. */
  identity: readonly string[];
  records: SalesforceRecord[];
}

const lines = (entries: readonly string[]) => entries.join('\n') || null;

/** Leaves room between two records, so that a new one can be placed there by hand. */
const sortOrder = (index: number) => (index + 1) * 10;

/** Parents come first, because a decision or an item needs its project. */
export function toObjects(content: ContentDocument): ObjectImport[] {
  const { candidate } = content;
  return [
    {
      object: 'Candidate__c',
      identity: ['Site_Key__c'],
      records: [
        {
          Site_Key__c: 'main',
          Name: candidate.name,
          Role__c: candidate.role,
          Tagline__c: candidate.tagline,
          Page_Title__c: candidate.pageTitle,
          Page_Description__c: candidate.pageDescription ?? null,
          Headline__c: candidate.headline,
          Intro__c: candidate.intro,
          Looking_For__c: candidate.lookingFor ?? null,
          Location__c: candidate.location,
          Experience__c: candidate.experience ?? null,
          Email__c: candidate.email,
          LinkedIn_URL__c: candidate.linkedinUrl ?? null,
          GitHub_URL__c: candidate.githubUrl ?? null,
          Trailblazer_URL__c: candidate.trailblazerUrl ?? null,
          Resume_Path__c: candidate.resumeUrl ?? null,
          About_Heading__c: candidate.aboutHeading,
          About__c: lines(candidate.about),
          Personal_Detail__c: candidate.personalDetail ?? null,
          Contact_Heading__c: candidate.contactHeading,
          Contact_Text__c: candidate.contactText,
          Badges__c: candidate.badges,
          Points__c: candidate.points,
          Superbadges__c: candidate.superbadges,
          Trails__c: candidate.trails,
          Rank__c: candidate.rank ?? null,
          Stats_Date__c: candidate.statsDate,
        },
      ],
    },
    {
      object: 'Experience__c',
      identity: ['Type__c', 'Name', 'Organisation__c'],
      records: content.experience.map((entry, index) => ({
        Name: entry.title,
        Type__c: entry.type,
        Organisation__c: entry.organisation,
        Start_Date__c: entry.startDate ?? null,
        End_Date__c: entry.endDate ?? null,
        Is_Current__c: entry.isCurrent,
        Highlights__c: lines(entry.highlights),
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: entry.showOnSite,
      })),
    },
    {
      object: 'Credential__c',
      identity: ['Type__c', 'Name'],
      records: content.credentials.map((credential, index) => ({
        Name: credential.name,
        Type__c: credential.type,
        Issued_Date__c: credential.issuedDate ?? null,
        Verify_URL__c: credential.verifyUrl ?? null,
        Image_Key__c: credential.imageKey ?? null,
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: credential.showOnSite,
      })),
    },
    {
      object: 'Skill__c',
      identity: ['Type__c', 'Name'],
      records: content.skills.map((skill, index) => ({
        Name: skill.name,
        Type__c: skill.type,
        Description__c: skill.type === 'Strength' ? skill.description : null,
        Icon_Key__c: skill.type === 'Strength' ? skill.iconKey : null,
        Tools__c: skill.type === 'Tools' ? lines(skill.tools) : null,
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: skill.showOnSite,
      })),
    },
    {
      object: 'Project__c',
      identity: ['Slug__c'],
      records: content.projects.map((project, index) => ({
        Name: project.title,
        Slug__c: project.slug,
        Summary__c: project.summary,
        Image_Key__c: project.imageKey,
        Domain__c: project.domain ?? null,
        Role__c: project.role ?? null,
        Team__c: project.team ?? null,
        Timeline__c: project.timeline ?? null,
        Tools__c: lines(project.tools),
        Demo_URL__c: project.demoUrl ?? null,
        Repository_URL__c: project.repositoryUrl ?? null,
        Problem_Summary__c: project.problemSummary ?? null,
        Result__c: project.result ?? null,
        Situation__c: project.situation ?? null,
        Audience__c: project.audience ?? null,
        Impact__c: project.impact ?? null,
        Challenge__c: project.challenge ?? null,
        Failure_Handling__c: project.failureHandling ?? null,
        Testing__c: project.testing ?? null,
        Result_Before__c: project.resultBefore ?? null,
        Result_After__c: project.resultAfter ?? null,
        Result_Measure__c: project.resultMeasure ?? null,
        Limitation__c: project.limitation ?? null,
        Lesson_Learned__c: project.lessonLearned ?? null,
        Lesson_Differently__c: project.lessonDifferently ?? null,
        Lesson_Next__c: project.lessonNext ?? null,
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: project.showOnSite,
      })),
    },
    {
      object: 'Decision__c',
      identity: ['Project__r.Slug__c', 'Question__c'],
      records: content.decisions.map((decision, index) => ({
        'Project__r.Slug__c': decision.project,
        Question__c: decision.question,
        Options__c: lines(
          decision.options.map(({ name, forAndAgainst }) =>
            forAndAgainst ? `${name} | ${forAndAgainst}` : name,
          ),
        ),
        Choice__c: decision.choice,
        Reason__c: decision.reason,
        Cost__c: decision.cost ?? null,
        Effect__c: decision.effect ?? null,
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: decision.showOnSite,
      })),
    },
    {
      object: 'Project_Item__c',
      identity: ['Project__r.Slug__c', 'Type__c', 'Text__c'],
      records: content.projectItems.map((item, index) => ({
        'Project__r.Slug__c': item.project,
        Type__c: item.type,
        Text__c: item.text,
        Image_Key__c: item.imageKey ?? null,
        Caption__c: item.caption ?? null,
        Sort_Order__c: sortOrder(index),
        Show_on_Site__c: item.showOnSite,
      })),
    },
  ];
}

export interface Plan {
  object: string;
  create: SalesforceRecord[];
  update: ExistingRecord[];
  unchanged: number;
  /** In Salesforce but not in the file. An import never deletes them. */
  extra: string[];
}

/** Salesforce may return other line endings than it was given. */
const normal = (value: Value | undefined): Value =>
  typeof value === 'string' ? value.replaceAll('\r\n', '\n') : (value ?? null);

export function planImport(
  { object, identity, records }: ObjectImport,
  existing: readonly ExistingRecord[],
): Plan {
  const keyOf = (record: SalesforceRecord) =>
    JSON.stringify(identity.map((field) => String(normal(record[field])).toLowerCase()));
  const label = (record: SalesforceRecord) => identity.map((field) => record[field]).join(' / ');

  const found = new Map<string, ExistingRecord>();
  for (const record of existing) {
    const key = keyOf(record);
    if (found.has(key)) {
      throw new Error(
        `${object} already has two records for "${label(record)}". Delete one in Salesforce first.`,
      );
    }
    found.set(key, record);
  }

  const plan: Plan = { object, create: [], update: [], unchanged: 0, extra: [] };
  const seen = new Set<string>();
  for (const record of records) {
    const key = keyOf(record);
    if (seen.has(key)) {
      throw new Error(`The file has two records for "${label(record)}" in ${object}.`);
    }
    seen.add(key);

    const match = found.get(key);
    if (!match) {
      plan.create.push(record);
    } else if (Object.entries(record).some(([field, value]) => normal(match[field]) !== value)) {
      plan.update.push({ ...record, Id: match.Id });
    } else {
      plan.unchanged += 1;
    }
  }
  plan.extra = existing.filter((record) => !seen.has(keyOf(record))).map(label);
  return plan;
}
