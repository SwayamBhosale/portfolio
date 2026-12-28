/**
 * GET /services/apexrest/portfolio/v1/content
 *
 * Returns everything the public site shows as one JSON document. The site build calls it once.
 */
@RestResource(urlMapping='/portfolio/v1/content')
global with sharing class PortfolioContentApi {
    @HttpGet
    global static void getContent() {
        RestResponse response = RestContext.response;
        response.addHeader('Content-Type', 'application/json');
        response.addHeader('Cache-Control', 'no-store');
        try {
            // Empty fields are left out, so the site hides that part of the page.
            response.responseBody = Blob.valueOf(JSON.serialize(PortfolioContentService.build(), true));
            response.statusCode = 200;
        } catch (QueryException error) {
            // The message names objects and fields, so it goes to the log and not to the caller.
            System.debug(LoggingLevel.ERROR, error.getMessage());
            response.responseBody = Blob.valueOf('{"error":"This user cannot read the portfolio content."}');
            response.statusCode = 403;
        }
    }
}
