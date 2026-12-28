@IsTest
private class PortfolioPublisherTest {
    /** Answers like Vercel, or fails like a connection that does not work. */
    private class DeployHook implements HttpCalloutMock {
        private final Integer status;
        private Integer calls = 0;
        private HttpRequest request;

        private DeployHook(Integer status) {
            this.status = status;
        }

        public HttpResponse respond(HttpRequest request) {
            this.calls++;
            this.request = request;
            if (status == null) {
                throw new CalloutException('https://api.vercel.com/secret-address timed out');
            }
            HttpResponse response = new HttpResponse();
            response.setStatusCode(status);
            response.setBody('{"job":{"id":"1","state":"PENDING"}}');
            return response;
        }
    }

    @TestSetup
    static void createCandidate() {
        insert new Candidate__c(
            Name = 'Test Person',
            Role__c = 'Developer',
            Tagline__c = 'Developer',
            Page_Title__c = 'Test Person',
            Headline__c = 'I connect things.',
            Intro__c = 'Hello.',
            Location__c = 'Somewhere',
            Email__c = 'person@example.com',
            About_Heading__c = 'About',
            Contact_Heading__c = 'Contact',
            Contact_Text__c = 'Write to me.',
            Badges__c = 1,
            Points__c = 1,
            Superbadges__c = 1,
            Trails__c = 1,
            Stats_Date__c = Date.newInstance(2026, 12, 23)
        );
        Id profileId = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'].Id;
        List<User> users = new List<User>();
        for (String name : new List<String>{ 'owner', 'reader' }) {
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
                    Username = name + '@portfolio-publisher.example.com'
                )
            );
        }
        insert users;
        Map<String, Id> permissionSets = new Map<String, Id>();
        for (PermissionSet permissions : [
            SELECT Id, Name
            FROM PermissionSet
            WHERE Name IN ('Portfolio_Admin', 'Portfolio_Site_Read')
        ]) {
            permissionSets.put(permissions.Name, permissions.Id);
        }
        insert new List<PermissionSetAssignment>{
            new PermissionSetAssignment(
                AssigneeId = users[0].Id,
                PermissionSetId = permissionSets.get('Portfolio_Admin')
            ),
            new PermissionSetAssignment(
                AssigneeId = users[1].Id,
                PermissionSetId = permissionSets.get('Portfolio_Site_Read')
            )
        };
    }

    @IsTest
    static void savesTheTimeAfterVercelAccepts() {
        DeployHook hook = new DeployHook(201);
        Datetime before = System.now().addSeconds(-1);

        PortfolioPublisher.Result result = publishAs('owner', hook, 1);

        Assert.isTrue(result.isStarted);
        Assert.areEqual('POST', hook.request.getMethod());
        Assert.areEqual('callout:Vercel_Deploy_Hook', hook.request.getEndpoint());
        Assert.isTrue(findCandidate().Last_Published__c >= before);
    }

    @IsTest
    static void startsOneBuildForSeveralRequests() {
        DeployHook hook = new DeployHook(201);

        publishAs('owner', hook, 3);

        Assert.areEqual(1, hook.calls);
    }

    @IsTest
    static void keepsTheTimeWhenVercelRefuses() {
        PortfolioPublisher.Result result = publishAs('owner', new DeployHook(404), 1);

        Assert.isFalse(result.isStarted);
        Assert.isTrue(result.message.contains('404'), result.message);
        Assert.isNull(findCandidate().Last_Published__c);
    }

    @IsTest
    static void hidesTheAddressWhenVercelCannotBeReached() {
        PortfolioPublisher.Result result = publishAs('owner', new DeployHook(null), 1);

        Assert.isFalse(result.isStarted);
        Assert.isFalse(result.message.contains('secret-address'), 'The address of the hook is a secret');
        Assert.isNull(findCandidate().Last_Published__c);
    }

    @IsTest
    static void saysThatTheBuildStartedWhenOnlyTheTimeFails() {
        PortfolioPublisher.Result result = publishAs('reader', new DeployHook(201), 1);

        Assert.isTrue(result.isStarted);
        Assert.isTrue(result.message.contains('could not be saved'), result.message);
        Assert.isNull(findCandidate().Last_Published__c);
    }

    private static PortfolioPublisher.Result publishAs(String name, DeployHook hook, Integer times) {
        Test.setMock(HttpCalloutMock.class, hook);
        PortfolioPublisher.Request request = new PortfolioPublisher.Request();
        request.candidateId = findCandidate().Id;
        List<PortfolioPublisher.Request> requests = new List<PortfolioPublisher.Request>();
        for (Integer index = 0; index < times; index++) {
            requests.add(request);
        }
        List<PortfolioPublisher.Result> results;
        User publisher = [SELECT Id FROM User WHERE Username = :name + '@portfolio-publisher.example.com'];
        System.runAs(publisher) {
            Test.startTest();
            results = PortfolioPublisher.publish(requests);
            Test.stopTest();
        }
        Assert.areEqual(times, results.size(), 'A flow needs one result for each request');
        return results[0];
    }

    private static Candidate__c findCandidate() {
        return [SELECT Id, Last_Published__c FROM Candidate__c];
    }
}
