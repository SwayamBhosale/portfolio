@IsTest
private class PortfolioContentApiTest {
    @TestSetup
    static void createReaders() {
        Id profileId = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'].Id;
        List<User> users = new List<User>();
        for (String name : new List<String>{ 'reader', 'stranger' }) {
            users.add(
                new User(
                    Alias = name.left(8),
                    Email = name + '@example.com',
                    EmailEncodingKey = 'UTF-8',
                    LanguageLocaleKey = 'en_US',
                    LastName = name,
                    LocaleSidKey = 'en_GB',
                    ProfileId = profileId,
                    TimeZoneSidKey = 'Asia/Kolkata',
                    Username = name + '@portfolio-content-api.example.com'
                )
            );
        }
        insert users;
        insert new PermissionSetAssignment(
            AssigneeId = users[0].Id,
            PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Portfolio_Site_Read'].Id
        );
    }

    @IsTest
    static void returnsVisibleContent() {
        insert newCandidate();
        insert new List<SObject>{
            new Experience__c(
                Name = 'Developer',
                Type__c = 'Work',
                Organisation__c = 'Company',
                Start_Date__c = '2025',
                Is_Current__c = true,
                Highlights__c = 'First point.\r\n\r\n  Second point.  ',
                Show_on_Site__c = true
            ),
            new Credential__c(
                Name = 'Specialist',
                Type__c = 'Certification',
                Issued_Date__c = '2025-12',
                Image_Key__c = 'agentforce-service',
                Show_on_Site__c = true
            )
        };
        Project__c project = newProject('first', 10, true);
        insert project;
        insert new Decision__c(
            Project__c = project.Id,
            Question__c = 'Events or a schedule?',
            Options__c = 'Events | Fast, but harder to replay\nSchedule',
            Choice__c = 'Events',
            Reason__c = 'Agents need the change at once.',
            Show_on_Site__c = true
        );
        insert newItem(project, 'Be quick.', 10, true);

        Map<String, Object> content = readAs('reader', 200);

        Map<String, Object> candidate = (Map<String, Object>) content.get('candidate');
        Assert.areEqual('Test Person', candidate.get('name'));
        Assert.areEqual(111, candidate.get('badges'), 'A count must be a whole number');
        Assert.areEqual('2026-12-23', candidate.get('statsDate'));
        Assert.areEqual(new List<Object>{ 'One.', 'Two.' }, candidate.get('about'));
        Assert.isFalse(candidate.containsKey('rank'), 'An empty field must be left out');

        Map<String, Object> experience = only(content, 'experience');
        Assert.areEqual('Developer', experience.get('title'));
        Assert.areEqual(new List<Object>{ 'First point.', 'Second point.' }, experience.get('highlights'));
        Assert.areEqual('agentforce-service', only(content, 'credentials').get('imageKey'));
        Assert.areEqual('first', only(content, 'projects').get('slug'));

        Map<String, Object> decision = only(content, 'decisions');
        Assert.areEqual('first', decision.get('project'));
        List<Object> options = (List<Object>) decision.get('options');
        Assert.areEqual(
            new Map<String, Object>{ 'name' => 'Events', 'forAndAgainst' => 'Fast, but harder to replay' },
            options[0]
        );
        Assert.areEqual(new Map<String, Object>{ 'name' => 'Schedule' }, options[1]);

        Assert.areEqual(
            new Map<String, Object>{ 'project' => 'first', 'type' => 'Goal', 'text' => 'Be quick.' },
            only(content, 'projectItems')
        );
    }

    @IsTest
    static void returnsOnlyTheFieldsOfEachSkillType() {
        insert new List<Skill__c>{
            new Skill__c(
                Name = 'Integration',
                Type__c = 'Strength',
                Description__c = 'Connecting systems.',
                Icon_Key__c = 'plug',
                Tools__c = 'Left over from before',
                Sort_Order__c = 1,
                Show_on_Site__c = true
            ),
            new Skill__c(
                Name = 'Automation',
                Type__c = 'Tools',
                Description__c = 'Left over from before',
                Tools__c = 'Flow\nApex',
                Sort_Order__c = 2,
                Show_on_Site__c = true
            )
        };

        List<Object> skills = (List<Object>) readAs('reader', 200).get('skills');

        Assert.areEqual(
            new Set<String>{ 'type', 'name', 'description', 'iconKey' },
            ((Map<String, Object>) skills[0]).keySet()
        );
        Assert.areEqual(new Set<String>{ 'type', 'name', 'tools' }, ((Map<String, Object>) skills[1]).keySet());
    }

    @IsTest
    static void leavesOutHiddenRecords() {
        Project__c shown = newProject('shown', 10, true);
        Project__c hidden = newProject('hidden', 20, false);
        insert new List<Project__c>{ shown, hidden };
        insert new List<Project_Item__c>{
            newItem(shown, 'Public.', 10, true),
            newItem(shown, 'Draft.', 20, false),
            newItem(hidden, 'Marked as visible, but its project is not.', 10, true)
        };
        insert new Experience__c(Name = 'Draft', Type__c = 'Work', Organisation__c = 'Company');
        insert new Credential__c(Name = 'Draft', Type__c = 'Status');
        insert new Skill__c(Name = 'Draft', Type__c = 'Strength');

        Map<String, Object> content = readAs('reader', 200);

        Assert.areEqual('shown', only(content, 'projects').get('slug'));
        Assert.areEqual('Public.', only(content, 'projectItems').get('text'));
        for (String name : new List<String>{ 'experience', 'credentials', 'skills' }) {
            Assert.areEqual(0, ((List<Object>) content.get(name)).size(), name + ' must not show a draft');
        }
    }

    @IsTest
    static void sortsByProjectThenByRecord() {
        Project__c second = newProject('second', 20, true);
        Project__c first = newProject('first', 10, true);
        Project__c unsorted = newProject('unsorted', null, true);
        insert new List<Project__c>{ unsorted, second, first };
        insert new List<Project_Item__c>{
            newItem(second, 'C', 5, true),
            newItem(first, 'B', 20, true),
            newItem(first, 'A', 10, true)
        };

        Map<String, Object> content = readAs('reader', 200);

        Assert.areEqual(new List<Object>{ 'first', 'second', 'unsorted' }, values(content, 'projects', 'slug'));
        Assert.areEqual(new List<Object>{ 'A', 'B', 'C' }, values(content, 'projectItems', 'text'));
    }

    @IsTest
    static void returnsEmptyListsForAnEmptyOrg() {
        Map<String, Object> content = readAs('reader', 200);

        Assert.isFalse(content.containsKey('candidate'), 'The site build stops when the candidate is missing');
        for (String name : content.keySet()) {
            Assert.areEqual(0, ((List<Object>) content.get(name)).size(), name + ' must be empty');
        }
        Assert.areEqual(6, content.size());
    }

    @IsTest
    static void refusesAUserWithoutAccess() {
        insert newCandidate();

        Map<String, Object> body = readAs('stranger', 403);

        Assert.areEqual(new Set<String>{ 'error' }, body.keySet());
        Assert.isFalse(String.valueOf(body.get('error')).contains('__c'), 'The error must not name fields');
    }

    @IsTest
    static void readerCannotChangeContent() {
        Candidate__c candidate = newCandidate();
        insert candidate;

        System.runAs(findUser('reader')) {
            Assert.isTrue(Schema.sObjectType.Candidate__c.isAccessible());
            Assert.isFalse(Schema.sObjectType.Candidate__c.isUpdateable());
            Assert.isFalse(Schema.sObjectType.Project__c.isCreateable());
            Assert.isFalse(Schema.sObjectType.Project_Item__c.isDeletable());
            Assert.isFalse(Schema.sObjectType.Candidate__c.fields.Last_Published__c.isAccessible());
            try {
                update as user new Candidate__c(Id = candidate.Id, Badges__c = 1);
                Assert.fail('The integration user must not be able to change content');
            } catch (TypeException error) {
                Assert.isTrue(error.getMessage().contains('UPDATE not allowed'), error.getMessage());
            }
        }
    }

    /** Calls the endpoint as one of the test users and returns the parsed body. */
    private static Map<String, Object> readAs(String name, Integer expectedStatus) {
        RestContext.request = new RestRequest();
        RestContext.response = new RestResponse();
        System.runAs(findUser(name)) {
            Test.startTest();
            PortfolioContentApi.getContent();
            Test.stopTest();
        }
        Assert.areEqual(expectedStatus, RestContext.response.statusCode);
        return (Map<String, Object>) JSON.deserializeUntyped(RestContext.response.responseBody.toString());
    }

    private static User findUser(String name) {
        return [SELECT Id FROM User WHERE Username = :name + '@portfolio-content-api.example.com'];
    }

    private static Map<String, Object> only(Map<String, Object> content, String name) {
        List<Object> records = (List<Object>) content.get(name);
        Assert.areEqual(1, records.size(), name + ' must have one record');
        return (Map<String, Object>) records[0];
    }

    private static List<Object> values(Map<String, Object> content, String name, String field) {
        List<Object> found = new List<Object>();
        for (Object record : (List<Object>) content.get(name)) {
            found.add(((Map<String, Object>) record).get(field));
        }
        return found;
    }

    private static Candidate__c newCandidate() {
        return new Candidate__c(
            Name = 'Test Person',
            Role__c = 'Developer',
            Tagline__c = 'Developer',
            Page_Title__c = 'Test Person',
            Headline__c = 'I connect things.',
            Intro__c = 'Hello.',
            Location__c = 'Somewhere',
            Email__c = 'person@example.com',
            About_Heading__c = 'About',
            About__c = 'One.\nTwo.',
            Contact_Heading__c = 'Contact',
            Contact_Text__c = 'Write to me.',
            Badges__c = 111,
            Points__c = 60400,
            Superbadges__c = 4,
            Trails__c = 9,
            Stats_Date__c = Date.newInstance(2026, 12, 23)
        );
    }

    private static Project__c newProject(String slug, Integer sortOrder, Boolean isShown) {
        return new Project__c(
            Name = slug,
            Slug__c = slug,
            Summary__c = 'A summary.',
            Image_Key__c = 'form',
            Sort_Order__c = sortOrder,
            Show_on_Site__c = isShown
        );
    }

    private static Project_Item__c newItem(Project__c project, String text, Integer sortOrder, Boolean isShown) {
        return new Project_Item__c(
            Project__c = project.Id,
            Type__c = 'Goal',
            Text__c = text,
            Sort_Order__c = sortOrder,
            Show_on_Site__c = isShown
        );
    }
}
