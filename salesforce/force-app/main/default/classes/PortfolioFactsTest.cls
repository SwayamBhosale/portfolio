@IsTest
private class PortfolioFactsTest {
    @TestSetup
    static void createUsers() {
        Id profileId = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'].Id;
        List<User> users = new List<User>();
        for (String name : new List<String>{ 'agent', 'stranger' }) {
            users.add(
                new User(
                    Alias = name,
                    Email = name + '@example.com',
                    EmailEncodingKey = 'UTF-8',
                    LanguageLocaleKey = 'en_US',
                    LastName = name,
                    LocaleSidKey = 'en_GB',
                    ProfileId = profileId,
                    TimeZoneSidKey = 'Asia/Kolkata',
                    Username = name + '@portfolio-facts.example.com'
                )
            );
        }
        insert users;
        List<PermissionSetAssignment> assignments = new List<PermissionSetAssignment>();
        for (PermissionSet permissions : [
            SELECT Id
            FROM PermissionSet
            WHERE Name IN ('Portfolio_Site_Read', 'Portfolio_Assistant')
        ]) {
            assignments.add(new PermissionSetAssignment(AssigneeId = users[0].Id, PermissionSetId = permissions.Id));
        }
        insert assignments;
    }

    @IsTest
    static void returnsPublicFactsAsText() {
        insert newCandidate();
        insert new List<SObject>{
            new Experience__c(
                Name = 'Developer',
                Type__c = 'Work',
                Organisation__c = 'Company',
                Is_Current__c = true,
                Highlights__c = 'First point.\nSecond point.',
                Show_on_Site__c = true
            ),
            new Credential__c(
                Name = 'Specialist',
                Type__c = 'Certification',
                Issued_Date__c = '2025-12',
                Show_on_Site__c = true
            ),
            new Skill__c(
                Name = 'Automation',
                Type__c = 'Tools',
                Tools__c = 'Flow\nApex',
                Show_on_Site__c = true
            )
        };
        Project__c project = newProject('shown', true);
        insert project;
        insert new Decision__c(
            Project__c = project.Id,
            Question__c = 'Events or a schedule?',
            Choice__c = 'Events',
            Reason__c = 'Agents need the change at once.',
            Show_on_Site__c = true
        );

        String facts = factsFor('agent');

        for (String expected : new List<String>{
            'Name: Test Person',
            'Trailhead on 2026-12-23: 111 badges, 60400 points, 4 superbadges, 9 trails',
            'Work: Developer, Company',
            '  End: This is the current position',
            '  Work done: Second point.',
            'Certification: Specialist\n  Issued: 2025-12',
            'Automation: Flow, Apex',
            'PROJECT: shown\nPage on this site: /projects/shown\nSummary: A summary.',
            'Decision: Events or a schedule?\n  Choice: Events'
        }) {
            Assert.isTrue(facts.contains(expected), 'Missing: ' + expected + '\nin:\n' + facts);
        }
        Assert.isFalse(facts.contains('null'), facts);
        Assert.isFalse(facts.contains('Timeline'), 'An empty field must be left out');
    }

    @IsTest
    static void leavesOutHiddenAndPrivateRecords() {
        insert newCandidate();
        Project__c hidden = newProject('hidden', false);
        insert hidden;
        insert new List<SObject>{
            new Project_Item__c(
                Project__c = hidden.Id,
                Type__c = 'Goal',
                Text__c = 'Draft goal',
                Show_on_Site__c = true
            ),
            new Experience__c(Name = 'Draft job', Type__c = 'Work', Organisation__c = 'Company'),
            new Contact_Message__c(
                Sender_Name__c = 'Visitor',
                Sender_Email__c = 'visitor@example.com',
                Event_Id__c = 'one'
            )
        };

        String facts = factsFor('agent');

        for (String unwanted : new List<String>{ 'hidden', 'Draft', 'Visitor', 'visitor@example.com' }) {
            Assert.isFalse(facts.contains(unwanted), unwanted + ' must not be public');
        }
    }

    @IsTest
    static void returnsNothingToSayForAnEmptyOrg() {
        Assert.areEqual('', factsFor('agent'));
    }

    @IsTest
    static void hidesTheReasonWhenFactsCannotBeRead() {
        insert newCandidate();

        Assert.areEqual('The facts cannot be read at the moment.', factsFor('stranger'));
    }

    @IsTest
    static void assistantCannotChangeAnything() {
        System.runAs(findUser('agent')) {
            for (SObjectType type : new List<SObjectType>{
                Candidate__c.SObjectType,
                Project__c.SObjectType,
                Contact_Message__c.SObjectType,
                Portfolio_Contact__e.SObjectType
            }) {
                DescribeSObjectResult access = type.getDescribe();
                Assert.isFalse(access.isCreateable(), access.getName());
                Assert.isFalse(access.isUpdateable(), access.getName());
                Assert.isFalse(access.isDeletable(), access.getName());
            }
            Assert.isFalse(Schema.sObjectType.Contact_Message__c.isAccessible(), 'Messages are private');
        }
    }

    private static String factsFor(String name) {
        PortfolioFacts.Request request = new PortfolioFacts.Request();
        request.caller = 'Test';
        List<PortfolioFacts.Result> results;
        System.runAs(findUser(name)) {
            Test.startTest();
            results = PortfolioFacts.getFacts(new List<PortfolioFacts.Request>{ request, request });
            Test.stopTest();
        }
        Assert.areEqual(2, results.size(), 'One result for each request');
        return results[0].facts;
    }

    private static User findUser(String name) {
        return [SELECT Id FROM User WHERE Username = :name + '@portfolio-facts.example.com'];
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
            About__c = 'One.',
            Contact_Heading__c = 'Contact',
            Contact_Text__c = 'Write to me.',
            Badges__c = 111,
            Points__c = 60400,
            Superbadges__c = 4,
            Trails__c = 9,
            Stats_Date__c = Date.newInstance(2026, 12, 23)
        );
    }

    private static Project__c newProject(String slug, Boolean isShown) {
        return new Project__c(
            Name = slug,
            Slug__c = slug,
            Summary__c = 'A summary.',
            Image_Key__c = 'form',
            Show_on_Site__c = isShown
        );
    }
}
