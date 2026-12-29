/** Tests the flow Save Contact Message with real events, published by the integration user. */
@IsTest
private class PortfolioContactTest {
    @TestSetup
    static void createSender() {
        User sender = new User(
            Alias = 'sender',
            Email = 'sender@example.com',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US',
            LastName = 'sender',
            LocaleSidKey = 'en_GB',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'].Id,
            TimeZoneSidKey = 'Asia/Kolkata',
            Username = 'sender@portfolio-contact.example.com'
        );
        insert sender;
        insert new PermissionSetAssignment(
            AssigneeId = sender.Id,
            PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Portfolio_Contact_Send'].Id
        );
    }

    @IsTest
    static void savesAMessageAndSendsAnEmail() {
        insert newCandidate();

        publish(newEvent('Hello.\nSecond line.'));

        Contact_Message__c saved = findOnlyMessage();
        Assert.areEqual('Visitor', saved.Sender_Name__c);
        Assert.areEqual('visitor@example.com', saved.Sender_Email__c);
        Assert.areEqual('Company', saved.Company__c);
        Assert.areEqual('Hello.\nSecond line.', saved.Message__c.replace('\r\n', '\n'));
        Assert.isNotNull(saved.Event_Id__c);
        Assert.isFalse(saved.Email_Failed__c, 'The email must be sent');
    }

    @IsTest
    static void keepsTheMessageWhenTheEmailFails() {
        // Without a candidate there is no address to send to.
        publish(newEvent('Keep me.'));

        Contact_Message__c saved = findOnlyMessage();
        Assert.areEqual('Keep me.', saved.Message__c);
        Assert.isTrue(saved.Email_Failed__c, 'The record must show that no email was sent');
    }

    @IsTest
    static void senderCanOnlyPublish() {
        System.runAs(findSender()) {
            Assert.isTrue(Schema.sObjectType.Portfolio_Contact__e.isCreateable());
            Assert.isFalse(Schema.sObjectType.Contact_Message__c.isAccessible(), 'Messages are private');
            Assert.isFalse(Schema.sObjectType.Contact_Message__c.isCreateable());
            Assert.isFalse(Schema.sObjectType.Candidate__c.isAccessible());
        }
    }

    private static void publish(Portfolio_Contact__e event) {
        System.runAs(findSender()) {
            Test.startTest();
            Database.SaveResult result = EventBus.publish(event);
            Assert.isTrue(result.isSuccess(), String.valueOf(result.getErrors()));
            // Delivers the event, so the flow runs before the next line.
            Test.stopTest();
        }
    }

    private static Contact_Message__c findOnlyMessage() {
        List<Contact_Message__c> messages = [
            SELECT Sender_Name__c, Sender_Email__c, Company__c, Message__c, Event_Id__c, Email_Failed__c
            FROM Contact_Message__c
        ];
        Assert.areEqual(1, messages.size(), 'One event must become one record');
        return messages[0];
    }

    private static User findSender() {
        return [SELECT Id FROM User WHERE Username = 'sender@portfolio-contact.example.com'];
    }

    private static Portfolio_Contact__e newEvent(String message) {
        return new Portfolio_Contact__e(
            Sender_Name__c = 'Visitor',
            Sender_Email__c = 'visitor@example.com',
            Company__c = 'Company',
            Message__c = message
        );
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
            Badges__c = 1,
            Points__c = 1,
            Superbadges__c = 1,
            Trails__c = 1,
            Stats_Date__c = Date.newInstance(2026, 12, 23)
        );
    }
}
