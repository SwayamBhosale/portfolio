/**
 * The only action of the assistant. It returns the facts that the public site already shows, as
 * plain text, and can change nothing. Nothing a visitor types reaches it.
 */
public with sharing class PortfolioFacts {
    /** An agent accepts only actions with an input. This one is a fixed text in the agent script. */
    public class Request {
        @InvocableVariable(
            label='Caller'
            description='The name of the agent that asks. It appears only in the error log.'
            required=true
        )
        public String caller;
    }

    public class Result {
        @InvocableVariable(
            label='Facts'
            description='Every public fact about Swayam Bhosale: role, experience, credentials, skills and projects. Anything that is not in this text is not known.'
        )
        public String facts;
    }

    @InvocableMethod(
        label='Get Portfolio Facts'
        description='Returns every public fact about Swayam Bhosale and the work: role, location, experience, certifications, skills, projects and contact details. Use it for every question about Swayam.'
    )
    public static List<Result> getFacts(List<Request> requests) {
        Result result = new Result();
        try {
            result.facts = describe(PortfolioContentService.build());
        } catch (QueryException error) {
            // The message names objects and fields, so it goes to the log and not to a visitor.
            System.debug(LoggingLevel.ERROR, requests[0].caller + ': ' + error.getMessage());
            result.facts = 'The facts cannot be read at the moment.';
        }
        // Salesforce expects one result for each request, and the facts are the same for all of them.
        List<Result> results = new List<Result>();
        for (Integer index = 0; index < requests.size(); index++) {
            results.add(result);
        }
        return results;
    }

    private static String describe(PortfolioContentService.Document content) {
        List<String> lines = new List<String>();
        addCandidate(lines, content.candidate);
        addExperience(lines, content.experience);
        addCredentials(lines, content.credentials);
        addSkills(lines, content.skills);
        for (PortfolioContentService.Project project : content.projects) {
            addProject(lines, project, content);
        }
        return String.join(lines, '\n');
    }

    private static void addCandidate(List<String> lines, PortfolioContentService.Candidate candidate) {
        if (candidate == null) {
            return;
        }
        lines.add('PERSON');
        add(lines, 'Name', candidate.name);
        add(lines, 'Role', candidate.role);
        add(lines, 'Location', candidate.location);
        add(lines, 'Experience', candidate.experience);
        add(lines, 'Looking for', candidate.lookingFor);
        add(lines, 'Introduction', candidate.intro);
        for (String paragraph : candidate.about) {
            add(lines, 'About', paragraph);
        }
        add(lines, 'Personal detail', candidate.personalDetail);
        add(lines, 'Email', candidate.email);
        add(lines, 'LinkedIn', candidate.linkedinUrl);
        add(lines, 'GitHub', candidate.githubUrl);
        add(lines, 'Trailblazer profile', candidate.trailblazerUrl);
        add(
            lines,
            'Trailhead on ' + String.valueOf(candidate.statsDate),
            String.format(
                '{0} badges, {1} points, {2} superbadges, {3} trails',
                new List<Object>{
                    String.valueOf(candidate.badges),
                    String.valueOf(candidate.points),
                    String.valueOf(candidate.superbadges),
                    String.valueOf(candidate.trails)
                }
            )
        );
        add(lines, 'Trailhead rank', candidate.rank);
    }

    private static void addExperience(List<String> lines, List<PortfolioContentService.Experience> records) {
        addHeading(lines, 'EXPERIENCE AND EDUCATION', records.isEmpty());
        for (PortfolioContentService.Experience record : records) {
            add(lines, record.type, record.title + ', ' + record.organisation);
            add(lines, '  Start', record.startDate);
            add(lines, '  End', record.isCurrent ? 'This is the current position' : record.endDate);
            for (String highlight : record.highlights) {
                add(lines, '  Work done', highlight);
            }
        }
    }

    private static void addCredentials(List<String> lines, List<PortfolioContentService.Credential> records) {
        addHeading(lines, 'CREDENTIALS', records.isEmpty());
        for (PortfolioContentService.Credential record : records) {
            add(lines, record.type, record.name);
            add(lines, '  Issued', record.issuedDate);
        }
    }

    private static void addSkills(List<String> lines, List<PortfolioContentService.Skill> records) {
        addHeading(lines, 'SKILLS', records.isEmpty());
        for (PortfolioContentService.Skill record : records) {
            add(lines, record.name, record.tools == null ? record.description : String.join(record.tools, ', '));
        }
    }

    private static void addProject(
        List<String> lines,
        PortfolioContentService.Project project,
        PortfolioContentService.Document content
    ) {
        addHeading(lines, 'PROJECT: ' + project.title, false);
        add(lines, 'Page on this site', '/projects/' + project.slug);
        add(lines, 'Summary', project.summary);
        add(lines, 'Domain', project.domain);
        add(lines, 'Role', project.role);
        add(lines, 'Team', project.team);
        add(lines, 'Timeline', project.timeline);
        add(lines, 'Built with', String.join(project.tools, ', '));
        add(lines, 'Live demo', project.demoUrl);
        add(lines, 'Source code', project.repositoryUrl);
        add(lines, 'Problem', project.problemSummary);
        add(lines, 'Before the project', project.situation);
        add(lines, 'Who it was for', project.audience);
        add(lines, 'What went wrong before', project.impact);
        add(lines, 'What made it hard', project.challenge);
        add(lines, 'When a part fails', project.failureHandling);
        add(lines, 'Testing', project.testing);
        add(lines, 'Result', project.result);
        add(lines, 'Measure', project.resultMeasure);
        add(lines, 'Measured before', project.resultBefore);
        add(lines, 'Measured after', project.resultAfter);
        add(lines, 'Limitation', project.limitation);
        add(lines, 'Learned', project.lessonLearned);
        add(lines, 'Would do differently', project.lessonDifferently);
        add(lines, 'Would build next', project.lessonNext);
        for (PortfolioContentService.Decision decision : content.decisions) {
            if (decision.project == project.slug) {
                add(lines, 'Decision', decision.question);
                add(lines, '  Choice', decision.choice);
                add(lines, '  Reason', decision.reason);
                add(lines, '  Cost', decision.cost);
                add(lines, '  Effect', decision.effect);
            }
        }
        for (PortfolioContentService.ProjectItem item : content.projectItems) {
            if (item.project == project.slug) {
                add(lines, item.type, item.text);
                add(lines, '  Detail', item.caption);
            }
        }
    }

    private static void addHeading(List<String> lines, String heading, Boolean isEmpty) {
        if (!isEmpty) {
            lines.add('');
            lines.add(heading);
        }
    }

    /** An empty field is left out, so that the assistant cannot mention something that is not there. */
    private static void add(List<String> lines, String label, String value) {
        if (String.isNotBlank(value)) {
            lines.add(label + ': ' + value);
        }
    }
}
