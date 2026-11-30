# Development and launch checklist

Use this checklist to record observed results. Unticked items are pending verification; the presence of source code does not establish a passing check.

## Build and configuration

- [x] Install dependencies successfully and retain the lockfile.
- [x] Run `npm run typecheck` without errors.
- [x] Run `npm test` and resolve any failures (40 passed).
- [ ] Build the latest admin version (the earlier baseline built successfully; the owner will run current builds).
- [x] Run `npm run check:config -- --production` for the intended settings.
- [x] Verify `.env.local`, service credentials and `.local/` are excluded from source control (archive is built from tracked files).

## Public experience

- [ ] Review Home, About, Portfolio, Expertise and Contact on desktop.
- [ ] Review all pages at phone and tablet widths; confirm no horizontal overflow.
- [ ] Test keyboard navigation, visible focus, skip link and mobile menu.
- [x] Confirm text, experience and qualifications match the supplied profile.
- [x] Confirm no fabricated projects, testimonials, clients or achievements appear.
- [x] Confirm no video, CV or photo is shown before the owner adds it.
- [x] Check email, WhatsApp and LinkedIn destinations.
- [ ] Verify Open Graph image, page metadata, favicon, `robots.txt` and `sitemap.xml`.

## Owner workflow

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
- [ ] Forged or expired sessions are rejected.
- [ ] A Firebase user outside `ADMIN_UIDS` is denied administration.
- [x] Mutations from an unrelated origin are rejected.
- [x] Draft projects are absent from public gallery/detail/API responses; sitemap and showreel use the same filtered data source.
- [x] Draft uploads cannot be fetched anonymously through the application.
- [ ] Admin routes are excluded from indexing and use private/no-store responses.
- [x] Deploy the deny-all browser Firestore rules and confirm unsigned reads are denied.
- [ ] Confirm missing production credentials keep administration locked.
- [ ] Confirm local mode cannot be used on the hosted production deployment.

## Production services

- [x] Connect the intended Firebase project and enable Google/Email sign-in.
- [x] Create the owner Firebase user and configure its exact UID.
- [x] Set the limited server identity's credentials securely.
- [x] Connect private Vercel Blob storage and verify read-only access.
- [ ] Verify real private video, image and PDF upload/delivery after deployment.
- [ ] Review storage, delivery and hosting allowances before enabling any paid services.
- [ ] Verify a real production upload, playback, publication and unpublication.
- [ ] Verify production persistence across server restarts and redeployments.
- [ ] Configure Resend with an authorised sender, or verify the honest email-app fallback.
- [x] Test local contact form validation and the honest email-app fallback; no email was transmitted.

## Deployment and handover

- [ ] Connect the intended source repository and Vercel account.
- [x] Set production environment variables and the final `NEXT_PUBLIC_SITE_URL`.
- [x] Add the final domain to Firebase Authentication’s authorised domains.
- [ ] Deploy successfully and verify the returned public HTTPS URL.
- [ ] Check availability of `utibepaul.vercel.app`; record the actual address if different.
- [ ] Test the public portfolio in a separate signed-out browser.
- [ ] Verify visitors can view published work but cannot edit it.
- [ ] Verify the owner can upload work from a phone as well as a laptop.
- [ ] Confirm routine dashboard updates preserve the recruiter URL.
- [ ] Explain that local development data does not migrate automatically.
- [ ] Explain that unreferenced media remains in storage until explicitly removed.
- [ ] Record tested results and any remaining limitations before declaring the site live.
