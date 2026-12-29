# Salesforce setup

How to connect a new Developer Edition org to the site, and how to use it afterwards. Metadata in `salesforce/` does most of the work. The parts below that are done by hand either hold a secret or belong to one org.

| Part | In git | Made by hand |
| --- | --- | --- |
| Objects, fields, rules, layouts, app, permission sets | Yes | |
| Content API, Publish action and flow | Yes | |
| External credential `Vercel Deploy` | Yes, it holds no secret | |
| Named credential `Vercel Deploy Hook` | No, its URL is a secret | Step 5 |
| Integration user | | Step 2 |
| External client apps, one for the content and one for the agent | No, they belong to one org | Steps 3 and 7 |
| Settings in Vercel | | Steps 4 and 8 |
| Contact event, object and flow | Yes | |
| Agent script and its action | Yes | Pasted and activated in step 6 |
| Agent user | | Step 6 |

## 1. Deploy the metadata and the content

```bash
sf org login web --alias portfolio
sf org display --target-org portfolio     # check the username before every deploy

cd salesforce
sf project deploy start --target-org portfolio --source-dir force-app \
  --test-level RunSpecifiedTests --tests PortfolioContentApiTest --tests PortfolioPublisherTest \
  --tests PortfolioContactTest --tests PortfolioFactsTest
sf org assign permset --name Portfolio_Admin --target-org portfolio

cd ../site
npm run content:import                    # shows what would change
npm run content:import -- --apply         # changes it
```

Always name the org with `--target-org portfolio`. A computer that is also used for work can have other orgs connected.

## 2. Create the integration user

The site build signs in as a user of its own. The user cannot open Salesforce in a browser and can only read the portfolio.

1. In Setup, open **Users**, then **New User**.
2. Last name `Portfolio Site Build`, your own email, and a username that looks like an email address and is not used in any other org.
3. User License **Salesforce Integration**, Profile **Minimum Access - API Only Integrations**. Save.
4. On the user's page, under **Permission Set License Assignments**, choose **Edit Assignments**, tick **Salesforce API Integration** and save. Without it, the next step fails.
5. Under **Permission Set Assignments**, choose **Edit Assignments**, add **Portfolio Site Read** and **Portfolio Contact Send**, and save.
6. Next to **Email**, choose **Verify** and follow the link in the message. The contact flow sends its email as this user, and Salesforce drops email from an address that is not verified, without an error.

## 3. Create the external client app

1. In Setup, open **External Client App Manager**, then **New External Client App**.
2. Name `Portfolio Site Build`, your own email, Distribution State **Local**.
3. Under **API (Enable OAuth Settings)**, tick **Enable OAuth**.
   - Callback URL: `https://login.salesforce.com/services/oauth2/success`. This flow never uses it, but the field is required.
   - Scope: only **Manage user data via APIs (api)**.
   - Under Flow Enablement, tick **Enable Client Credentials Flow**.
4. Choose **Create**.
5. On the **Policies** tab, choose **Edit**.
   - Tick **Enable Client Credentials Flow** and enter the username from step 2 under **Run As**.
   - Set Permitted Users to **Admin approved users are pre-authorized**, and select the permission set **Portfolio Site Read**.
   - Save.
6. On the **Settings** tab, under OAuth Settings, choose **Consumer Key and Secret**. Salesforce sends a code by email first.

A new app can take some minutes before it accepts a sign-in.

Put the values in `site/.env`, which git ignores, and test them:

```bash
cd site
cp -n .env.example .env     # then fill in the three SALESFORCE_ settings
npm run content:pull
git diff content/           # no difference means that both hold the same content
```

`SALESFORCE_DOMAIN` is the host name under **My Domain** in Setup, for example `example.my.salesforce.com`.

## 4. Set up Vercel

1. In the project, open **Settings**, **Environment Variables**. Add these for **Production** only, and mark the secret as sensitive:

   | Name | Value |
   | --- | --- |
   | `CONTENT_SOURCE` | `salesforce` |
   | `SALESFORCE_DOMAIN` | The host name |
   | `SALESFORCE_CLIENT_ID` | The consumer key |
   | `SALESFORCE_CLIENT_SECRET` | The consumer secret |

2. Open **Settings**, **Git**, **Deploy Hooks**. Create one with the name `Salesforce Publish` and the branch `main`, and copy its address.

Previews have none of these settings, so they use `site/content/portfolio.json`. The option that exposes system environment variables must stay on, because the build uses `VERCEL_ENV` to know that it is a production build.

## 5. Create the named credential

1. In Setup, open **Named Credentials**, then **New** on the Named Credentials tab.
2. Label `Vercel Deploy Hook`, Name `Vercel_Deploy_Hook`.
3. URL: the address of the deploy hook.
4. External Credential **Vercel Deploy**.
5. Untick **Generate Authorization Header**. Save.

Anyone who has the address can start builds. If it leaks, delete the hook in Vercel, create a new one and change the URL here.

## 6. Create the agent

The agent is a service agent, because the Agent API does not support the type "Agentforce (Default)". It runs as a user of its own, who can read the public content and nothing else.

1. In Setup, open **Einstein Setup** and turn on **Einstein**. The page can show it as off after a refresh although the org has stored it as on. **View Setup Audit Trail** shows the last change.
2. Create the agent user. In Setup, open **Users**, **New User**, with the User License **Einstein Agent** and the Profile **Einstein Agent User**. Then assign these permission sets:
   - **Agentforce Service Agent User**, **Agentforce Service Agent Object Access** and **Prompt Template User**, which every service agent needs
   - **Portfolio Assistant** and **Portfolio Site Read**
3. Copy the agent script with the username of that user in it:

   ```bash
   sed 's/"AGENT_USER"/"<username>"/' \
     salesforce/force-app/main/default/aiAuthoringBundles/Portfolio_Messenger/Portfolio_Messenger.agent | pbcopy
   ```

4. In the App Launcher, open **Agentforce Studio**, **Agents**, **New Agent**, and select the template **Agentforce Service Agent**. Name it `Portfolio Messenger`, so that its developer name is `Portfolio_Messenger`.
5. Switch from **Canvas** to **Script**, delete everything the template brought, and paste the script.
6. **Save**. When Problems shows no error, choose **Commit Version** and then **Activate**.

For a change, edit the script in git first, then make a new version in the builder and repeat steps 3, 5 and 6. Afterwards ask the 20 questions in `docs/testing.md` again. Never add an action that creates, changes or deletes data: the safety of the agent rests on having none.

## 7. Create the external client app of the agent

It is separate from the one in step 3, so each secret opens only one door and can be replaced alone.

1. In **External Client App Manager**, choose **New External Client App**. Name `Portfolio Assistant`, your own email, Distribution State **Local**.
2. Tick **Enable OAuth**, with the same callback URL as in step 3.
3. Scopes: **Manage user data via APIs (api)**, **Perform requests at any time (refresh_token, offline_access)**, **Access chatbot services (chatbot_api)** and **Access the Salesforce API Platform (sfap_api)**.
4. Under Flow Enablement, tick **Enable Client Credentials Flow**. Under Security, tick **Issue JSON Web Token (JWT)-based access tokens for named users**, and untick the three options that require a secret or PKCE for other flows.
5. Choose **Create**. On the **Policies** tab, choose **Edit**, tick **Enable Client Credentials Flow** and enter the integration user from step 2 under **Run As**. Save.
6. On the **Settings** tab, under OAuth Settings, choose **Consumer Key and Secret**.

## 8. Turn on the contact form and the assistant

Add these in Vercel for **Production** only, and in `site/.env` to test them locally. Mark the two secrets as sensitive.

| Name | Value |
| --- | --- |
| `CONTACT_ENABLED` | `true` |
| `AGENT_ENABLED` | `true` |
| `AGENT_CLIENT_ID` | The consumer key from step 7 |
| `AGENT_CLIENT_SECRET` | The consumer secret from step 7 |
| `AGENT_ID` | `sf data query --target-org portfolio -q "SELECT Id FROM BotDefinition WHERE DeveloperName = 'Portfolio_Messenger'"` |
| `AGENT_SESSION_SECRET` | The output of `openssl rand -base64 48`, a different one for each place |

To turn a part off, set its switch to `false` and redeploy. A new value for `AGENT_SESSION_SECRET` ends every open conversation, and nothing else.

## 9. Limit requests

1. In the Vercel project, open **Firewall**, then **Configure**, then **New Rule**. Name it `Limit API requests`.
2. If **Request Path** starts with `/api/`, and **Method** equals `POST`.
3. Then **Rate Limit**: **Fixed Window**, 60 seconds, 20 requests, key **IP**, and the follow-up **Too Many Requests (429)**.
4. **Save Rule**, **Review Changes**, **Publish**. It works at once, without a new deployment.

A question needs one request, so a person does not reach the limit. The Hobby plan allows one rule of this kind for each project.

## Everyday use

1. Open the **Portfolio** app and edit the records. Tick **Show on Site** when a record is ready.
2. On the candidate, choose **Publish**, then **Publish now**.
3. The live site changes when the build in Vercel finishes.

**Last Published** shows when Vercel accepted the request. It does not prove that the build finished. If the site has not changed after ten minutes, open the latest deployment in Vercel. Its log says what is wrong, and the live site stays as it was.

- **New image:** Salesforce holds only the name of an image. Commit the file to the site repository first, then use its name as the image key.
- **Backup:** run `npm run content:pull` after a larger change and commit the file. Hidden records are not included, so drafts never reach the public repository.
- **Restore:** `npm run content:import` loads the file into the org. It replaces newer edits in Salesforce with what the file says, so look at the preview first. It never deletes a record.

## Who can do what

| | Portfolio Admin | Portfolio Site Read | Portfolio Contact Send | Portfolio Assistant |
| --- | --- | --- | --- | --- |
| For | Swayam | The integration user and the agent user | The integration user | The agent user |
| Content | Create, read, change, delete | Read | No | No |
| Content API | Yes | Yes | No | No |
| Portfolio facts action | No | No | No | Yes |
| Contact messages | Read, change, delete | No | Publish the event only | No |
| Publish | Yes | No | No | No |
| `Last Published` and `Site Key` | Yes | Not visible | Not visible | Not visible |

The content API returns only records that are shown on the site. The integration user could still read a hidden record with its own query, so **hidden does not mean confidential**. Never write client names or internal details in any record.

Checked on 28 December 2026 with the real sign-in of the integration user: it sees only the seven portfolio objects, it cannot change them, and it cannot read accounts, contacts or `Last Published`. Like every Salesforce user, it can read the names and email addresses of the other users in the org.

## Replace the consumer secret

Do this at once if the secret was shown anywhere, for example in a chat, a screenshot or a log.

1. In **External Client App Manager**, open the app, then **Settings**, **OAuth Settings**, **Consumer Key and Secret**, and create new values there.
2. Update `SALESFORCE_CLIENT_ID` and `SALESFORCE_CLIENT_SECRET` in Vercel and in `site/.env`.
3. Run `npm run content:pull` to test them. A build that ran with the old values fails, and the live site stays as it was.

## When something fails

| Message | Cause |
| --- | --- |
| `these are not set: ...` | A setting is missing in Vercel or in `.env` |
| `invalid_client_id` or `invalid_client` | The consumer key or secret is wrong, or the app is only some minutes old |
| `invalid_grant` | The run-as user is missing, inactive or not approved for the app |
| `answered with 403` | The integration user does not have Portfolio Site Read |
| `no JSON` | The host name is wrong, or the org is asleep. Log in to wake it |
| `Publishing the contact event failed: 403` | The integration user does not have Portfolio Contact Send |
| `Starting a session failed: 404` | `AGENT_ID` is wrong, or the agent is not active |
| A message was sent, but there is no record | The event subscription is stuck. See below |
| A record, but no email | The address of the integration user is not verified. See step 2 |
| `The content from the "salesforce" source is not valid` | A record breaks a rule of the site. The message names the field |
| `Vercel could not be reached` in Publish | The named credential is missing, or you do not have Portfolio Admin |
| `Vercel refused the request with status 404` in Publish | The deploy hook was deleted or replaced |

### A stuck event subscription

On 29 December 2026 the form said "Delivered", but no record appeared. Salesforce showed the subscription as running, without an error, and its position did not move when a new event was sent.

```bash
sf data query --target-org portfolio -q "SELECT Name, Status, Position, LastError FROM EventBusSubscriber"
```

Deploying the unchanged flow again renewed the subscription. Events that were sent before are not picked up again, so those messages are lost. After a change in Setup, send a test message.
