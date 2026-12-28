/**
 * Builds the content document of the public site. The site checks it against
 * site/src/content-source/schema.ts, so property names here must match that file.
 *
 * Every query runs in user mode. The caller needs access to each object and field, and a missing
 * permission is an error instead of a silently shorter document.
 */
public with sharing class PortfolioContentService {
    public class Document {
        public Candidate candidate;
        public List<Experience> experience = new List<Experience>();
        public List<Credential> credentials = new List<Credential>();
        public List<Skill> skills = new List<Skill>();
        public List<Project> projects = new List<Project>();
        public List<Decision> decisions = new List<Decision>();
        public List<ProjectItem> projectItems = new List<ProjectItem>();
    }

    public static Document build() {
        Document content = new Document();
        content.candidate = findCandidate();
        for (Experience__c record : [
            SELECT Name, Type__c, Organisation__c, Start_Date__c, End_Date__c, Is_Current__c, Highlights__c
            FROM Experience__c
            WHERE Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.experience.add(new Experience(record));
        }
        for (Credential__c record : [
            SELECT Name, Type__c, Issued_Date__c, Verify_URL__c, Image_Key__c
            FROM Credential__c
            WHERE Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.credentials.add(new Credential(record));
        }
        for (Skill__c record : [
            SELECT Name, Type__c, Description__c, Icon_Key__c, Tools__c
            FROM Skill__c
            WHERE Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.skills.add(new Skill(record));
        }
        addProjects(content);
        return content;
    }

    /** The unique site key means there is at most one record. */
    private static Candidate findCandidate() {
        List<Candidate__c> records = [
            SELECT
                Name, Role__c, Tagline__c, Page_Title__c, Page_Description__c, Headline__c, Intro__c,
                Looking_For__c, Location__c, Experience__c, Email__c, LinkedIn_URL__c, GitHub_URL__c,
                Trailblazer_URL__c, Resume_Path__c, About_Heading__c, About__c, Personal_Detail__c,
                Contact_Heading__c, Contact_Text__c, Badges__c, Points__c, Superbadges__c, Trails__c,
                Rank__c, Stats_Date__c
            FROM Candidate__c
            WITH USER_MODE
            LIMIT 1
        ];
        return records.isEmpty() ? null : new Candidate(records[0]);
    }

    /** Decisions and items of a hidden project stay hidden, even when they are marked as visible. */
    private static void addProjects(Document content) {
        for (Project__c record : [
            SELECT
                Name, Slug__c, Summary__c, Image_Key__c, Domain__c, Role__c, Team__c, Timeline__c, Tools__c,
                Demo_URL__c, Repository_URL__c, Problem_Summary__c, Result__c, Situation__c, Audience__c,
                Impact__c, Challenge__c, Failure_Handling__c, Testing__c, Result_Before__c, Result_After__c,
                Result_Measure__c, Limitation__c, Lesson_Learned__c, Lesson_Differently__c, Lesson_Next__c
            FROM Project__c
            WHERE Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.projects.add(new Project(record));
        }
        for (Decision__c record : [
            SELECT Project__r.Slug__c, Question__c, Options__c, Choice__c, Reason__c, Cost__c, Effect__c
            FROM Decision__c
            WHERE Show_on_Site__c = TRUE AND Project__r.Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Project__r.Sort_Order__c ASC NULLS LAST, Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.decisions.add(new Decision(record));
        }
        for (Project_Item__c record : [
            SELECT Project__r.Slug__c, Type__c, Text__c, Image_Key__c, Caption__c
            FROM Project_Item__c
            WHERE Show_on_Site__c = TRUE AND Project__r.Show_on_Site__c = TRUE
            WITH USER_MODE
            ORDER BY Project__r.Sort_Order__c ASC NULLS LAST, Sort_Order__c ASC NULLS LAST, Name
        ]) {
            content.projectItems.add(new ProjectItem(record));
        }
    }

    /** Lists are stored as long text with one entry on each line. */
    private static List<String> toLines(String value) {
        List<String> entries = new List<String>();
        if (String.isBlank(value)) {
            return entries;
        }
        for (String entry : value.split('\n')) {
            if (String.isNotBlank(entry)) {
                entries.add(entry.trim());
            }
        }
        return entries;
    }

    public class Candidate {
        public String name;
        public String role;
        public String tagline;
        public String pageTitle;
        public String pageDescription;
        public String headline;
        public String intro;
        public String lookingFor;
        public String location;
        public String experience;
        public String email;
        public String linkedinUrl;
        public String githubUrl;
        public String trailblazerUrl;
        public String resumeUrl;
        public String aboutHeading;
        public List<String> about;
        public String personalDetail;
        public String contactHeading;
        public String contactText;
        public Integer badges;
        public Integer points;
        public Integer superbadges;
        public Integer trails;
        public String rank;
        public Date statsDate;

        private Candidate(Candidate__c record) {
            name = record.Name;
            role = record.Role__c;
            tagline = record.Tagline__c;
            pageTitle = record.Page_Title__c;
            pageDescription = record.Page_Description__c;
            headline = record.Headline__c;
            intro = record.Intro__c;
            lookingFor = record.Looking_For__c;
            location = record.Location__c;
            experience = record.Experience__c;
            email = record.Email__c;
            linkedinUrl = record.LinkedIn_URL__c;
            githubUrl = record.GitHub_URL__c;
            trailblazerUrl = record.Trailblazer_URL__c;
            resumeUrl = record.Resume_Path__c;
            aboutHeading = record.About_Heading__c;
            about = toLines(record.About__c);
            personalDetail = record.Personal_Detail__c;
            contactHeading = record.Contact_Heading__c;
            contactText = record.Contact_Text__c;
            // A Salesforce number is a decimal, and JSON would show it as 111.0.
            badges = record.Badges__c.intValue();
            points = record.Points__c.intValue();
            superbadges = record.Superbadges__c.intValue();
            trails = record.Trails__c.intValue();
            rank = record.Rank__c;
            statsDate = record.Stats_Date__c;
        }
    }

    public class Experience {
        public String type;
        public String title;
        public String organisation;
        public String startDate;
        public String endDate;
        public Boolean isCurrent;
        public List<String> highlights;

        private Experience(Experience__c record) {
            type = record.Type__c;
            title = record.Name;
            organisation = record.Organisation__c;
            startDate = record.Start_Date__c;
            endDate = record.End_Date__c;
            isCurrent = record.Is_Current__c;
            highlights = toLines(record.Highlights__c);
        }
    }

    public class Credential {
        public String name;
        public String type;
        public String issuedDate;
        public String verifyUrl;
        public String imageKey;

        private Credential(Credential__c record) {
            name = record.Name;
            type = record.Type__c;
            issuedDate = record.Issued_Date__c;
            verifyUrl = record.Verify_URL__c;
            imageKey = record.Image_Key__c;
        }
    }

    public class Skill {
        public String type;
        public String name;
        public String description;
        public String iconKey;
        public List<String> tools;

        /** Each type has its own fields, and the site rejects a field of the other type. */
        private Skill(Skill__c record) {
            type = record.Type__c;
            name = record.Name;
            if (type == 'Tools') {
                tools = toLines(record.Tools__c);
            } else {
                description = record.Description__c;
                iconKey = record.Icon_Key__c;
            }
        }
    }

    public class Project {
        public String slug;
        public String title;
        public String summary;
        public String imageKey;
        public String domain;
        public String role;
        public String team;
        public String timeline;
        public List<String> tools;
        public String demoUrl;
        public String repositoryUrl;
        public String problemSummary;
        public String result;
        public String situation;
        public String audience;
        public String impact;
        public String challenge;
        public String failureHandling;
        public String testing;
        public String resultBefore;
        public String resultAfter;
        public String resultMeasure;
        public String limitation;
        public String lessonLearned;
        public String lessonDifferently;
        public String lessonNext;

        private Project(Project__c record) {
            slug = record.Slug__c;
            title = record.Name;
            summary = record.Summary__c;
            imageKey = record.Image_Key__c;
            domain = record.Domain__c;
            role = record.Role__c;
            team = record.Team__c;
            timeline = record.Timeline__c;
            tools = toLines(record.Tools__c);
            demoUrl = record.Demo_URL__c;
            repositoryUrl = record.Repository_URL__c;
            problemSummary = record.Problem_Summary__c;
            result = record.Result__c;
            situation = record.Situation__c;
            audience = record.Audience__c;
            impact = record.Impact__c;
            challenge = record.Challenge__c;
            failureHandling = record.Failure_Handling__c;
            testing = record.Testing__c;
            resultBefore = record.Result_Before__c;
            resultAfter = record.Result_After__c;
            resultMeasure = record.Result_Measure__c;
            limitation = record.Limitation__c;
            lessonLearned = record.Lesson_Learned__c;
            lessonDifferently = record.Lesson_Differently__c;
            lessonNext = record.Lesson_Next__c;
        }
    }

    public class Decision {
        public String project;
        public String question;
        public List<Option> options = new List<Option>();
        public String choice;
        public String reason;
        public String cost;
        public String effect;

        private Decision(Decision__c record) {
            project = record.Project__r.Slug__c;
            question = record.Question__c;
            for (String entry : toLines(record.Options__c)) {
                options.add(new Option(entry));
            }
            choice = record.Choice__c;
            reason = record.Reason__c;
            cost = record.Cost__c;
            effect = record.Effect__c;
        }
    }

    public class Option {
        public String name;
        public String forAndAgainst;

        /** Reads "Name | for and against". The second part is optional. */
        private Option(String entry) {
            name = entry.substringBefore('|').trim();
            String detail = entry.substringAfter('|').trim();
            forAndAgainst = String.isBlank(detail) ? null : detail;
        }
    }

    public class ProjectItem {
        public String project;
        public String type;
        public String text;
        public String imageKey;
        public String caption;

        private ProjectItem(Project_Item__c record) {
            project = record.Project__r.Slug__c;
            type = record.Type__c;
            text = record.Text__c;
            imageKey = record.Image_Key__c;
            caption = record.Caption__c;
        }
    }
}
