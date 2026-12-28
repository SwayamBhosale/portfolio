/**
 * Starts a build of the public site by calling its Vercel deploy hook. The Publish flow uses it.
 *
 * The address of the hook is a secret, because anyone who has it can start a build. It is only in
 * the named credential, so it must never be part of a message or a log here.
 */
public with sharing class PortfolioPublisher {
    private static final String DEPLOY_HOOK = 'callout:Vercel_Deploy_Hook';
    private static final Integer TIMEOUT_MILLISECONDS = 15000;

    public class Request {
        @InvocableVariable(label='Candidate ID' required=true)
        public Id candidateId;
    }

    public class Result {
        @InvocableVariable(label='Build Started')
        public Boolean isStarted;
        @InvocableVariable(label='Message')
        public String message;

        private Result(Boolean isStarted, String message) {
            this.isStarted = isStarted;
            this.message = message;
        }
    }

    @InvocableMethod(
        label='Publish Portfolio'
        description='Starts a build of the public site, then saves the time on the candidate.'
        category='Portfolio'
        callout=true
    )
    public static List<Result> publish(List<Request> requests) {
        // There is one site, so one build is enough for any number of requests.
        Result result = startBuild();
        if (result.isStarted) {
            result = saveTime(requests, result);
        }
        List<Result> results = new List<Result>();
        for (Request request : requests) {
            results.add(result);
        }
        return results;
    }

    private static Result startBuild() {
        HttpRequest request = new HttpRequest();
        request.setEndpoint(DEPLOY_HOOK);
        request.setMethod('POST');
        request.setTimeout(TIMEOUT_MILLISECONDS);
        Integer status;
        try {
            status = new Http().send(request).getStatusCode();
        } catch (CalloutException error) {
            // The text of this error can contain the address, so only its type is logged.
            System.debug(LoggingLevel.ERROR, 'Deploy hook: ' + error.getTypeName());
            return new Result(
                false,
                'Vercel could not be reached. Check the named credential "Vercel Deploy Hook", then try again.'
            );
        }
        if (status < 200 || status > 299) {
            return new Result(
                false,
                'Vercel refused the request with status ' + status + '. The deploy hook may have been deleted or replaced.'
            );
        }
        return new Result(true, 'The build has started. The live site changes when it finishes, usually in a few minutes.');
    }

    private static Result saveTime(List<Request> requests, Result started) {
        Map<Id, Candidate__c> candidates = new Map<Id, Candidate__c>();
        for (Request request : requests) {
            candidates.put(
                request.candidateId,
                new Candidate__c(Id = request.candidateId, Last_Published__c = System.now())
            );
        }
        try {
            update as user candidates.values();
            return started;
        } catch (Exception error) {
            // The build is already running, so the user must not think that publishing failed.
            System.debug(LoggingLevel.ERROR, error.getMessage());
            return new Result(true, started.message + ' The time in Last Published could not be saved.');
        }
    }
}
