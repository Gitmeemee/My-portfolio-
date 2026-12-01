# Development and launch checklist

Use this checklist to record observed results. Unticked items are pending verification; the presence of source code does not establish a passing check.

The Cloudinary update is published at `https://utibepaul.vercel.app`. Source `a44344b` reached READY as `dpl_GscC4kSVk7zPVehsfhfQjnuNSYB3`, passed 10 staged checks, was promoted and passed 14 public-alias checks without authentication or a protection bypass. All 55 unit tests, TypeScript validation and the 41-second cloud build passed. The connected Free account permits 100 MB videos and 10 MB images/raw files; the application's 500 MB ceiling does not increase these account limits. Real Cloudinary upload and playback remain unverified. Eight published projects and nine registered video uploads are preserved, but the private Blob store is inactive and its media remains unreadable. The owner needs to replace those media references using phone originals. The final owner browser check could not open `/admin` because automatic review reported a usage limit; the deployed preview UI was not observed.

## Published Cloudinary release

- [x] Implement signed browser video chunks, progress/cancellation and same-destination signature refresh.
- [x] Implement stored upload intents and exact completion verification against authenticated Cloudinary metadata.
- [x] Read and clamp account limits in source: at most 500 MB per video, with 100 MB fallback; at most 10 MB for images and PDFs. Chunking does not raise the account's allowance.
- [x] Implement clickable project covers, **Preview work**, draft status and retry/error controls without publishing content.
- [x] Run all 55 unit tests and TypeScript validation successfully; the new checks are metadata/helper tests without cloud writes.
- [x] Diagnose current failure through read-only checks: Blob `BillingStateInactive`, nine blobs, approximately 1.03 GB; private read HTTP 403 and public media HTTP 502.
- [x] Complete owner sign-in to the existing Cloudinary account and save its existing credentials securely in ignored local settings and Vercel production settings; preserve Firebase and Blob settings.
- [x] Verify API ping and usage read-only: Free plan, video 104857600 bytes, image/raw 10485760 bytes. No new key, paid plan or GitHub OAuth email grant was used.
- [x] Deploy the exact candidate successfully, pass 10 staged HTTP checks and promote it to the public alias.
- [x] Pass 14 unauthenticated public-alias checks: six HTML pages/public API 200, eight projects preserved, Firebase configured/Cloudinary selected, anonymous+forged data 401 and four anonymous mutation/signing/completion requests 401.
- [ ] Verify the new preview controls, cancellation/retry behavior and keyboard/phone layout in the deployed browser.
- [ ] Upload a phone original, replace an existing project's blocked video and verify playback/seeking and signed-out publication/unpublication.
- [ ] Verify a real Cloudinary draft remains private, then test image and PDF delivery; confirm the Free-account PDF/archive delivery setting if needed.
- [ ] Confirm existing project descriptions, order and publication settings remain intact. No Blob migration or deletion has been performed.

## Build and configuration

- [x] Install dependencies successfully and retain the lockfile.
- [x] Run `npm run typecheck` without errors.
- [x] Run `npm test` and resolve any failures (55 passed, including Cloudinary validation and chunk helper checks).
- [x] Build the earlier released admin version successfully (owner-run build, Next.js 16.4.6); the current Cloudinary release passed Vercel's cloud build without a new local build.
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

Checked interaction and upload items in this section refer to the isolated local QA described in `QA-REPORT.md`. They do not establish the current Cloudinary flow. Production records contain the owner's work, but its existing Blob media cannot be read.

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
- [x] Confirm draft filtering in isolated local QA and shared public-data helpers; the earlier release's production public API returned zero published projects. Current production has eight published projects.
- [x] Confirm draft media is denied anonymously in isolated local QA; repeat with a real Cloudinary draft after deployment.
- [x] Verify `/admin` HTML includes `noindex`, and admin paths are excluded from robots and sitemap.
- [ ] Verify private/no-store response headers on the production admin pages and APIs.
- [x] Deploy the deny-all browser Firestore rules and confirm unsigned reads are denied.
- [ ] Confirm missing production credentials keep administration locked.
- [ ] Confirm local mode cannot be used on the hosted production deployment.

## Production services

- [ ] Save one project with multiple categories and confirm it appears once under each selected public filter and once in All Projects.
- [ ] Use Arrange in and Move to first/up/down on a phone; confirm each category's order persists independently of the overall order and other categories.
- [ ] Verify Published/Drafts filters keep hidden rows stable during up/down moves and that Move to first targets the entire selected arrangement.
- [x] Connect the intended Firebase project and enable Google/Email sign-in.
- [x] Create the owner Firebase user and configure its exact UID.
- [x] Observe enabled Google and owner email/password controls in the live admin sign-in UI.
- [x] Confirm the owner's existing authenticated session opens the updated live workspace and displays its 500 MB video limit.
- [x] Set the limited server identity's credentials securely.
- [x] Connect private Vercel Blob storage and read store metadata; the store currently reports an inactive billing state and private media reads fail.
- [x] Connect the existing Cloudinary account and verify API authentication and account limits read-only.
- [x] Confirm all eight published videos now reference registered Cloudinary uploads and return valid bounded public MP4 ranges; browser picture/audio decoding remains a separate check.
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
- [x] Deploy the earlier production candidate successfully and pass its 12 HTTP checks; the current Cloudinary release has its own 10 staged/14 public checks recorded above.
- [x] Promote the earlier verified deployment and pass the same 12 checks at `https://utibepaul.vercel.app` without authentication or a bypass.
- [x] Confirm the requested `utibepaul.vercel.app` address is the public portfolio alias.
- [x] Open the live homepage and admin sign-in UI in a signed-out in-app browser.
- [x] Verify anonymous admin-data and empty project/upload-signing requests return HTTP 401; forged admin-data requests also return HTTP 401.
- [x] Inspect the earlier release's preceding 30-minute log window: zero error/fatal records, with no further result page. This historical scan does not describe the current media failure.
- [ ] Verify a real published video/image and its playback or delivery from a signed-out browser.
- [ ] Verify the owner can upload work from a phone as well as a laptop.
- [ ] Confirm routine dashboard updates preserve the recruiter URL.
- [ ] Explain that local development data does not migrate automatically.
- [ ] Explain that unreferenced media remains in storage until explicitly removed.
- [x] Record the release checks and remaining owner-workflow limitations in `QA-REPORT.md`.
