# Development and launch checklist

Use this checklist to record observed results. Unticked items are pending verification; the presence of source code does not establish a passing check.

The owner completed the latest local build with Next.js 16.4.6. Production deployment `dpl_A1cwKH9U2xmW1Wckdus6Ua4j2KT9`, built from `a1d3e62`, was promoted to `https://utibepaul.vercel.app` after the candidate passed 12 HTTP checks. The public alias passed the same checks without authentication or a bypass. Earlier local workflow checks are identified below; they do not establish that the updated production upload workflow has passed.

## Build and configuration

- [x] Install dependencies successfully and retain the lockfile.
- [x] Run `npm run typecheck` without errors.
- [x] Run `npm test` and resolve any failures (41 passed, including the 500 MB video boundary).
- [x] Build the latest admin version successfully (owner-run build, Next.js 16.4.6).
- [x] Run `npm run check:config -- --production` for the intended settings.
- [x] Verify `.env.local`, service credentials and `.local/` are excluded from source control (archive is built from tracked files).

## Public experience

- [x] Review the live homepage's blue, white and black layout in a signed-out in-app browser.
- [ ] Review the remaining public pages visually on desktop; all five public pages passed HTTP availability checks.
- [ ] Review all pages at phone and tablet widths; confirm no horizontal overflow.
- [ ] Test keyboard navigation, visible focus, skip link and mobile menu.
- [x] Confirm text, experience and qualifications match the supplied profile.
- [x] Confirm no fabricated projects, testimonials, clients or achievements appear.
- [x] Confirm no video, CV or photo is shown before the owner adds it.
- [x] Check email, WhatsApp and LinkedIn destinations.
- [x] Verify `robots.txt`, `sitemap.xml` and `opengraph-image` return HTTP 200; robots and sitemap use the public canonical domain and exclude admin paths.
- [ ] Review page metadata, favicon and rendered social-sharing previews.

## Owner workflow — earlier isolated local baseline

Checked interaction and upload items in this section refer to the isolated local QA described in `QA-REPORT.md`. Actual owner sign-in and uploads through the updated production UI remain pending.

- [x] Enable explicit local mode and create the initial owner password with no default credentials (isolated QA account).
- [x] Confirm later local sign-ins require the chosen password.
- [x] Test new project creation, draft saving, editing and display order.
- [x] Upload a supported MP4 and a thumbnail; observe progress and successful decoding/byte-range delivery.
- [x] Create a JPEG thumbnail from an uploaded MP4 in the browser and save it to a private draft.
- [ ] Test a YouTube link and a Vimeo link.
- [x] Confirm invalid file types, oversize files and unsafe links are rejected.
- [x] Confirm a project requires a video or image to publish; showreels require a video.
- [ ] Publish a real project and confirm it appears publicly without redeployment.
- [x] Select featured work and a homepage showreel (QA project).
- [x] Unpublish the work and confirm it disappears publicly.
- [ ] Confirm deletion requires confirmation and removes the project from the portfolio.
- [ ] Test profile, experience, qualifications, skills, tools and contact updates.
- [ ] Upload and download a real PDF CV and display a real portrait.
- [x] Confirm clear loading, error and empty states.
- [x] Confirm logout removes access to the dashboard and owner APIs.

## Privacy and authorisation

- [x] Anonymous requests cannot read admin data or create projects/uploads; all owner routes reviewed for the shared server guard.
- [x] Confirm forged sessions are rejected by the production admin-data endpoint.
- [ ] Verify rejection of expired or revoked Firebase owner sessions.
- [ ] A Firebase user outside `ADMIN_UIDS` is denied administration.
- [x] Mutations from an unrelated origin are rejected.
- [x] Confirm draft filtering in isolated local QA and shared public-data helpers; the production public API also returned zero published projects.
- [x] Confirm draft media is denied anonymously in isolated local QA; repeat with the owner's first real production draft.
- [x] Verify `/admin` HTML includes `noindex`, and admin paths are excluded from robots and sitemap.
- [ ] Verify private/no-store response headers on the production admin pages and APIs.
- [x] Deploy the deny-all browser Firestore rules and confirm unsigned reads are denied.
- [ ] Confirm missing production credentials keep administration locked.
- [ ] Confirm local mode cannot be used on the hosted production deployment.

## Production services

- [x] Connect the intended Firebase project and enable Google/Email sign-in.
- [x] Create the owner Firebase user and configure its exact UID.
- [x] Observe enabled Google and owner email/password controls in the live admin sign-in UI.
- [x] Confirm the owner's existing authenticated session opens the updated live workspace and displays its 500 MB video limit.
- [x] Set the limited server identity's credentials securely.
- [x] Connect private Vercel Blob storage and verify read-only access.
- [ ] Verify real private video, image and PDF upload/delivery after deployment.
- [ ] Review storage, delivery and hosting allowances before enabling any paid services.
- [ ] Verify a real production upload, playback, publication and unpublication.
- [ ] Verify production persistence across server restarts and redeployments.
- [ ] Configure Resend with an authorised sender, or verify the honest email-app fallback.
- [x] Test local contact form validation and the honest email-app fallback; no email was transmitted.

## Deployment and handover

- [x] Link the intended Vercel project and account for CLI deployment.
- [ ] Optional: connect a Git repository for automatic deployments (this release used Vercel CLI).
- [x] Set production environment variables and the final `NEXT_PUBLIC_SITE_URL`.
- [x] Add the final domain to Firebase Authentication’s authorised domains.
- [x] Deploy the exact production candidate successfully and pass its 12 HTTP checks.
- [x] Promote the verified deployment and pass the same 12 checks at `https://utibepaul.vercel.app` without authentication or a bypass.
- [x] Confirm the requested `utibepaul.vercel.app` address is the public portfolio alias.
- [x] Open the live homepage and admin sign-in UI in a signed-out in-app browser.
- [x] Verify anonymous admin-data and empty project/upload-signing requests return HTTP 401; forged admin-data requests also return HTTP 401.
- [x] Inspect the released deployment's preceding 30-minute log window: zero error/fatal records, with no further result page.
- [ ] Verify a real published video/image and its playback or delivery from a signed-out browser.
- [ ] Verify the owner can upload work from a phone as well as a laptop.
- [ ] Confirm routine dashboard updates preserve the recruiter URL.
- [ ] Explain that local development data does not migrate automatically.
- [ ] Explain that unreferenced media remains in storage until explicitly removed.
- [x] Record the release checks and remaining owner-workflow limitations in `QA-REPORT.md`.
