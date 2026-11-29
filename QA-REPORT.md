# Verification record

Tested on 29 November 2026, using an isolated local workspace. QA uploads and account data are outside the tracked source and are not part of the public portfolio.

## Passed

- TypeScript validation and the Next.js production build.
- 13 automated validation/file-upload tests.
- 35 HTTP integration checks covering owner login, anonymous and forged sessions, cross-origin requests, drafts, publishing, unpublishing, ordering, profile/showreel changes, media privacy, byte ranges, deletion, logout and saved data across sessions.
- Production dependency audit: **0 vulnerabilities** after updating Firebase/Firebase Admin and pinning the compatible patched gRPC dependency.
- Desktop homepage and dashboard visual review at 1366 px; phone review at 390 px. Reviewed all five public routes and the owner project/profile forms. Checked representative pages for horizontal overflow.
- Mobile navigation and project category selection.
- Real MP4 upload (Mozilla CC0 sample, isolated QA only), video metadata/frame decoding, JPEG thumbnail creation, thumbnail upload and draft saving through the browser UI.
- Profile form saving and owner sign-out through the UI.
- Contact form produces an explicit email-app continuation when delivery is not configured. No test email was sent.

## Requires the owner's production accounts

- Firebase project, owner user UID, email/password provider, service-account settings and Firestore rules deployment.
- Cloudinary credentials and verification of authenticated video/image/PDF delivery on the selected account.
- Optional Resend sender configuration, or continued use of the tested email-app fallback.
- GitHub authenticated push and Vercel account/project connection, followed by verification of the returned public URL.
- The owner's actual videos, profile photo and CV; the two supplied project names remain unpublished drafts.

Firebase and Cloudinary network integration cannot be verified without those account settings. Production administration fails closed when they are absent. The repository contains `.env.example` and setup guidance; no private credentials or QA account are committed.
