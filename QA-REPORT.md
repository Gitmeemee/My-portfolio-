# Verification record

## Current admin setup — 30 November 2026

- 40 unit checks and TypeScript validation passed. The production dependency audit reports zero vulnerabilities.
- Google and email sign-in are enabled for `utibe-paul-portfolio`; the public website, localhost and loopback sign-in domains are authorised.
- The exact owner account exists and is enabled. Its UID is kept in private configuration.
- The dedicated server identity has only Firebase Authentication Admin and Cloud Datastore User roles. Its private key is excluded from Git and deployment file uploads, and production credentials were saved as Vercel server settings.
- Firestore rules were deployed. A real unsigned database request was denied; the server credential can read the portfolio document.
- A private Vercel Blob store is connected, and its credential successfully listed store metadata. Both current store credentials and OIDC connections are supported by the uploader.
- No application build, development server or new application deployment was started for these changes, at the owner's request.

The proposed temporary cloud write/upload tests were blocked by automatic approval review because that exact test-data creation/deletion was not approved. Only read-only cloud checks ran. Actual upload, playback and publishing through the updated UI remain to be verified after the owner builds and deploys this version.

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

- Build and deploy the updated source; the existing public deployment predates the latest admin changes.
- Sign in with the owner's Google account and verify a real video/image upload, draft privacy, publication, playback, seek ranges and unpublication from a signed-out browser.
- Check the updated mobile editor, profile/site-text corrections, portrait and PDF CV upload.
- Optional Resend sender configuration, or continued use of the tested email-app fallback.
- The owner's actual videos, profile photo and CV; the two supplied project names remain unpublished drafts.

Production administration fails closed when its owner configuration is absent. No private credentials or QA account are committed. Dashboard content changes retain the recruiter URL after the updated application is deployed.
