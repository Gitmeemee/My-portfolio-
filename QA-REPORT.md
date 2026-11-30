# Verification record

## 500 MB video upload update — 30 November 2026

- Source `b0a3bad` passed Vercel's production build and was deployed as `dpl_HXgaxkiUX9Ch7bh7kra1pWjNQLjh`. All 12 staged HTTP checks passed; the same build was promoted to `https://utibepaul.vercel.app`, which passed the same 12 checks without authentication or a deployment-protection bypass.
- The existing owner session opened the updated live workspace successfully. Opening a blank project form showed **MP4 · up to 500 MB**. No project was saved or file uploaded during this browser check; the owner's original open form was preserved.
- Private Blob videos now accept up to 500 × 1024 × 1024 bytes per file. Browser validation, server upload intents, signed upload constraints and completion validation use the same shared policy. The editor displays **500 MB** and explains that the total storage allowance is separate.
- All 41 unit checks and TypeScript validation passed. The added boundary check uses file metadata only: a video above the old 100 MB cap and a video exactly at 500 MB are accepted, while one byte over 500 MB is rejected by browser, intent and completion validation. No large test file was allocated or uploaded.
- Direct multipart uploads remain enabled. Video upload intents and their scoped credentials share a four-hour expiry, allowing slower connections to complete. Other upload types retain their one-hour expiry and 10 MB limits.
- The optional local and Cloudinary single-request uploaders retain 100 MB video caps, enforced in browser and server. The live portfolio uses private Blob storage.
- Vercel Hobby's shared storage/transfer allowances remain unchanged. No paid plan or account setting was changed. Real production upload and playback of a 500 MB video remain unverified.

## Published release — 30 November 2026

- The owner ran the latest local production build successfully with Next.js 16.4.6. All application routes were included in the successful build.
- After the owner explicitly approved publication, Vercel CLI deployed source commit `a1d3e62` to production candidate `dpl_A1cwKH9U2xmW1Wckdus6Ua4j2KT9`. The candidate reached READY after a 1 minute 4 second cloud build and 19 seconds of post-build work.
- All 12 HTTP checks passed against the exact candidate using normal Vercel CLI access. That same deployment was then promoted successfully.
- The public address, **https://utibepaul.vercel.app**, passed all 12 HTTP checks without authentication or a deployment-protection bypass. Home, About, Portfolio, Expertise, Contact and the admin sign-in shell returned HTTP 200. The public portfolio API returned HTTP 200 with zero published projects. Admin status reported Firebase configured and private Blob storage selected.
- Anonymous and forged-session admin-data requests returned application HTTP 401. Anonymous project-creation and Blob upload-signing requests with empty JSON bodies also returned HTTP 401. These checks created no application sessions, uploads or portfolio content.
- A signed-out in-app browser review of the public homepage confirmed the blue, white and black layout. The live `/admin` sign-in UI displayed an enabled **Continue with Google** control and owner email/password sign-in. This observation does not establish that owner authentication has completed successfully.
- `robots.txt`, `sitemap.xml` and `opengraph-image` returned HTTP 200. Robots and sitemap used the canonical public domain and excluded admin routes. The live `/admin` HTML included `noindex`.
- A Vercel CLI scan scoped to this released deployment and the preceding 30 minutes returned zero error/fatal records, with no additional result page. This is a measured log window, not a guarantee about future requests.
- This release used Vercel CLI deployment. No Git repository connection or automatic Git deployment workflow was configured.

These results verify public availability and the tested unauthorised-access boundaries. They do not verify the owner's production sign-in, media upload, delivery or publishing workflow. The owner's first real video/image upload, playback, publication and unpublication remain pending.

## Current admin setup — 30 November 2026

- 40 unit checks and TypeScript validation passed. The production dependency audit reports zero vulnerabilities.
- Google and email sign-in are enabled for `utibe-paul-portfolio`; the public website, localhost and loopback sign-in domains are authorised.
- The exact owner account exists and is enabled. Its UID is kept in private configuration.
- The dedicated server identity has only Firebase Authentication Admin and Cloud Datastore User roles. Its private key is excluded from Git and deployment file uploads, and production credentials were saved as Vercel server settings.
- Firestore rules were deployed. A real unsigned database request was denied; the server credential can read the portfolio document.
- A private Vercel Blob store is connected, and its credential successfully listed store metadata. Both current store credentials and OIDC connections are supported by the uploader.
- The owner completed the local build, and the later explicit publication approval permitted the cloud deployment recorded above.

The proposed temporary cloud write/upload tests were blocked by automatic approval review because that exact test-data creation/deletion was not approved. No temporary cloud upload, content-write or deletion tests were run. Actual owner sign-in, upload, playback and publishing through the updated production UI remain to be verified.

## Earlier local baseline — 29 November 2026

These checks used an isolated local workspace before the newer image/site-text/Blob changes. QA uploads and account data are outside tracked source and are not part of the public portfolio.

- TypeScript validation and the Next.js production build.
- 13 automated validation/file-upload tests.
- 35 HTTP integration checks covering owner login, anonymous and forged sessions, cross-origin requests, drafts, publishing, unpublishing, ordering, profile/showreel changes, media privacy, byte ranges, deletion, logout and saved data across sessions.
- Production dependency audit: **0 vulnerabilities** after updating Firebase/Firebase Admin and pinning the compatible patched gRPC dependency.
- Desktop homepage and dashboard visual review at 1366 px; phone review at 390 px. Reviewed all five public routes and the owner project/profile forms. Checked representative pages for horizontal overflow.
- Mobile navigation and project category selection.
- Real MP4 upload (Mozilla CC0 sample, isolated QA only), video metadata/frame decoding, JPEG thumbnail creation, thumbnail upload and draft saving through the browser UI.
- Profile form saving and owner sign-out through the UI.
- Contact form produces an explicit email-app continuation when delivery is not configured. No test email was sent.

## Remaining owner verification

- Sign in with the owner's Google account and verify a real video/image upload, draft privacy, publication, playback, seek ranges and unpublication from a signed-out browser.
- Check the updated mobile editor, profile/site-text corrections, portrait and PDF CV upload.
- Optional Resend sender configuration, or continued use of the tested email-app fallback.
- The owner's actual videos, profile photo and CV; the two supplied project names remain unpublished drafts.

Production administration fails closed when its owner configuration is absent. No private credentials or QA account are committed. Dashboard content updates use the same public portfolio URL; the first real production update remains to be verified.
