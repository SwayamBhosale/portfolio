# Runbook

How to run the site, and what to do when something breaks. Setup from nothing is in `docs/salesforce-setup.md`.

| What | Where |
| --- | --- |
| Live site | <https://swayambhosale.vercel.app> |
| Content and messages | The **Portfolio** app in the Salesforce org with the CLI alias `portfolio` |
| Builds, settings, logs, firewall | The project in Vercel |
| Code and automatic checks | <https://github.com/SwayamBhosale/portfolio> |

A failure in Salesforce never takes the pages down. They are finished files, and a failed build does not replace them.

## Update content and publish

1. Open the **Portfolio** app and edit the record. Tick **Show on Site** when it is ready.
2. Open the candidate record, choose **Publish**, then **Publish now**.
3. After a few minutes, look at the live site. If nothing changed after ten minutes, go to [When a build fails](#when-a-build-fails).
4. Save a backup, from a new branch:

   ```bash
   cd site
   npm run content:pull
   git diff content/        # shows exactly what was edited in Salesforce
   ```

   Commit the file and open a pull request.

Salesforce is where content is edited, and `site/content/portfolio.json` is the backup. **Pull before you import.** An import puts the values of the file over newer ones in Salesforce.

## Add an image

The code must know the image before a record names it. Otherwise the next build stops.

| Kind | File | Key in Salesforce |
| --- | --- | --- |
| Screenshot of a project | `site/src/assets/projects/<key>.png` | **Image Key** of a project item with the type Screen |
| Drawing of a project | A new kind in `ProjectArt.astro` and in `schema.ts` | A new value of **Image Key** on the project. Deploy the changed field first |
| Badge | `site/src/assets/badges/<key>.png` and a key in `badge-keys.ts` | A new value of **Image Key** on the credential |
| Portrait | `site/src/assets/photo.jpg` | None. The file is enough |
| Résumé | Replace `site/public/resume.pdf` | None |

1. Add the file on a new branch. Blur customer data and names first: the repository is public, and a deleted picture stays in its history.
2. Run `npm run check`, open a pull request, and merge it.
3. Wait until the build of `main` is live. Then edit the record and publish.

## Roll back in Vercel

For a release that broke the site. It takes seconds and does not need Salesforce.

1. Open the project in Vercel. On the tile of the production deployment, choose **Instant Rollback**.
2. Select the deployment before. The Hobby plan offers only that one.
3. **Continue**, check the address, then **Confirm Rollback**.
4. Open the live site and check it.

After a rollback, **new builds no longer go live by themselves**, and neither does Publish. When the fix is merged and its build has finished, choose **Manage** on the same tile, select the new deployment and confirm.

A rollback brings back the old pages together with the old endpoints. It does not change records in Salesforce, and it does not change settings.

## Switch off the form or the assistant

1. In Vercel, open **Settings**, **Environment Variables**, and set `CONTACT_ENABLED` or `AGENT_ENABLED` to `false` for Production.
2. In **Deployments**, open the menu of the newest one and choose **Redeploy**.

The site is complete without both, and the email address stays. To stop the assistant at once, without a build, deactivate the agent in Agentforce Studio. Visitors then see an apology and the email address.

## Replace a secret

Do it at once when a secret was seen anywhere outside the places below, for example in a chat, a picture or a log. Never put a value in git.

| Secret | Make a new one | Put it in | Test |
| --- | --- | --- | --- |
| `SALESFORCE_CLIENT_ID` and `SALESFORCE_CLIENT_SECRET` | Setup, **External Client App Manager**, `Portfolio Site Build`, **Settings**, **OAuth Settings**, **Consumer Key and Secret** | Vercel and `site/.env` | `npm run content:pull`, then redeploy and send a message through the form |
| `AGENT_CLIENT_ID` and `AGENT_CLIENT_SECRET` | The same, in the app `Portfolio Assistant` | Vercel and `site/.env` | Redeploy and ask the assistant a question |
| `AGENT_SESSION_SECRET` | `openssl rand -base64 48`, a different one for each place | Vercel and `site/.env` | Redeploy and ask a question. Open conversations start again |
| Address of the deploy hook | Vercel, **Settings**, **Git**, **Deploy Hooks**: delete the old one, create a new one for `main` | The URL of the named credential `Vercel Deploy Hook` in Salesforce | Click Publish, and see a new build in Vercel |

A changed setting works only after a new deployment. The first secret is used by the build **and** by the contact form, so until the redeployment the form shows an error and the email address.

## When a build fails

The live site stays as it was, so there is no hurry.

1. Open the newest deployment in Vercel and read the end of the **Build Logs**.
2. Find the message here.

| Message | What to do |
| --- | --- |
| `no connection`, `no answer within 15 seconds`, or an answer with 500 or higher | Salesforce was not available. Check <https://status.salesforce.com>, wait, then redeploy |
| `no JSON` | The host name is wrong or the org is asleep. Log in to the org, then redeploy |
| `invalid_client_id`, `invalid_client` or `invalid_grant` | A wrong secret, or the integration user is not active. See [Replace a secret](#replace-a-secret) |
| `these are not set` | A setting is missing in Vercel. The message names it |
| `answered with 403` | The integration user lost the permission set **Portfolio Site Read** |
| `The content from the "salesforce" source is not valid` | A record breaks a rule. The message names the list, the place in it and the field. Correct the record and publish again |
| `needs the picture` | A record names an image that is not in the repository. See [Add an image](#add-an-image) |
| `a production build must use salesforce` | `CONTENT_SOURCE` is missing or wrong in Vercel |
| Anything else | It is a problem of the code. Run `npm run check` on the same commit |

3. Never set `CONTENT_SOURCE` to `local` to get past a failure. Production refuses it, because old content would go live without anyone noticing.

If the deployment does not exist at all, Publish did not reach Vercel. The message on the Publish screen says why.

## When a message does not arrive

1. Look in the **Portfolio** app under **Contact Messages**.
2. **There is a record, but no email:** look in the spam folder. Then check that the address of the user `Portfolio Site Build` is verified. Salesforce drops email from an address that is not, without an error.
3. **There is no record:** the event subscription may be stuck. See the end of `docs/salesforce-setup.md`. Deploying the flow again renews it. Messages sent in the meantime are lost.

## Restore a lost Salesforce org

The metadata is in `salesforce/` and the content is in `site/content/portfolio.json`. **Contact messages are not backed up**, and neither are hidden records. The live site stays online the whole time. Only the form, the assistant and Publish stop.

1. In Vercel, switch off the form and the assistant, as described above. A redeployment needs content from Salesforce, so this works only while the old org still answers. If it does not, leave them: visitors see the email address.
2. Create a new Developer Edition org at <https://developer.salesforce.com>, with Agentforce.
3. Connect it under the old alias, and check the username before you continue:

   ```bash
   sf org login web --alias portfolio
   sf org display --target-org portfolio
   ```

4. Follow `docs/salesforce-setup.md` from step 1 to step 8. Step 1 deploys the metadata and loads the content. The other steps make the users, the apps, the named credential and the agent, which belong to one org and are not in git.
5. Put the new values in `site/.env` and run `npm run content:pull`. `git diff content/` must show no difference.
6. Put the new values in Vercel. `SALESFORCE_DOMAIN` and `AGENT_ID` change as well.
7. Click Publish. A finished build proves the content, the hook and the secrets together.
8. Send a test message, ask the assistant the 20 questions in `docs/testing.md`, and switch both on again.

## Every month

- [ ] Log in to the Salesforce org in a browser. A Developer Edition org stays only while it is used.
- [ ] Run `npm run content:pull` and commit the backup when it changed.
- [ ] Update packages on a new branch: `npm outdated`, `npm update`, `npm audit`, then `npm run check`. Read the release notes before a new major version.
- [ ] Send a message through the live form. The record and the email must both arrive. This is the only way to notice a stuck subscription.
- [ ] Ask the live assistant one question about the work and one about salary.
- [ ] Check that the rate limit works. After 20 requests in a minute the answer must be 429:

  ```bash
  seq 1 40 | xargs -P 4 -I{} curl -s -o /dev/null -w '%{http_code}\n' \
    -X POST -H 'content-type: application/json' -d '{}' \
    https://swayambhosale.vercel.app/api/contact | sort | uniq -c
  ```

  These requests have no origin, so the endpoint refuses them with 403 and nothing is sent.
- [ ] Update the Trailhead figures and their date in Salesforce. Remove a badge whose credential has lapsed.
- [ ] Delete contact messages that are no longer needed.
- [ ] Look at the live site on a phone.

Once a year, also replace every secret and check that `site/.nvmrc` names a Node version that is still supported.
