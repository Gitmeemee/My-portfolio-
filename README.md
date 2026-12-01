# Utibe Paul — Creative Portfolio

A professional blue, white and black portfolio for Utibe Paul, AI Creative Producer & Filmmaker. The public website presents published work. A separate private dashboard at `/admin` manages projects, profile information, the showreel and downloadable CV.

This source uses Next.js on Vercel, Firebase Authentication, server-side Firestore access and private media storage. The owner's existing Cloudinary account is now connected for the new upload flow; existing private Vercel Blob records remain supported.

The public portfolio is [portfolio-realwork.vercel.app](https://portfolio-realwork.vercel.app), with its owner workspace at [the private dashboard](https://portfolio-realwork.vercel.app/admin). The new address is live and passed public HTTP, sitemap, media delivery and origin-protection checks. The previous `utibepaul.vercel.app` address redirects permanently to it, preserving page paths and query strings; see `QA-REPORT.md` for the recorded release results. **Multiple categories and manual category ordering are deployed, preserving the eight existing projects and overall order.** All 72 unit tests, TypeScript validation and Vercel's cloud build passed. The Cloudinary update and small-video correction are also deployed. Read-only checks of **AI Personal Introduction** confirmed its saved upload matches Cloudinary's 42,376,475-byte MP4, its public project page returns 200, and beginning, suffix and middle video requests return correct 206 byte ranges. The final owner-preview browser check could not run because automatic review reported a usage limit before opening the dashboard; the deployed preview UI and browser video/audio decoding remain unverified. Owner sign-in, category editing and rearrangement on a phone, and a real upload through the corrected small-video path still need confirmation. The connected Free account allows **100 MB per video**, not the application's maximum 500 MB ceiling.

Read-only diagnosis initially found eight published projects and nine registered Blob video uploads. The connected private Blob store reports an inactive billing state, nine blobs and approximately 1.03 GB stored. A private Blob read returned HTTP 403, and its public media route returned HTTP 502. The owner has since replaced **AI Personal Introduction** with a working Cloudinary upload. The remaining phone originals need to be uploaded to Cloudinary and attached to their existing projects. A provider switch alone cannot transfer the unreadable Blob files. No paid plan has been enabled. See `QA-REPORT.md` for the evidence and remaining checks.

## Run on this laptop

On Windows, you can double-click **Start Portfolio.cmd** in this folder. Keep its window open, then visit `http://127.0.0.1:3000`. The dashboard is at `http://127.0.0.1:3000/admin`.

Use Node.js 24.x and npm. This project's VS Code setting opens new terminals in Command Prompt. In PowerShell, use `npm.cmd` instead of `npm` if Windows blocks `npm.ps1`. Open a terminal in this folder, then run:

```sh
npm install
npm run setup:local
npm run dev
```

Open the local address printed by Next.js. The development server binds to `127.0.0.1`.

Visit `/admin` to create your local owner password on first use. Use at least 12 characters. There is no default password. Subsequent visits require that password.

Local mode is explicitly enabled with `PORTFOLIO_LOCAL_MODE=true`. Its account, project records and uploaded files live in the ignored `.local/` folder. They stay on this computer and do not automatically transfer to Firebase or online media storage. Back up that folder if you start adding real work locally. Local mode is disabled on Vercel; it is for development and local review.

## Managing your portfolio

The private dashboard lets the owner:

- Create and edit projects, save drafts, publish or unpublish work.
- Open **Preview work**, or select a project's cover, to preview saved media without publishing a draft (included in this release; deployed interaction still needs checking).
- Upload MP4 videos or JPG, PNG and WebP artwork as projects, plus optional covers, a profile photo and a PDF CV.
- Use YouTube or Vimeo links instead of uploading a video.
- Select several categories for one project, add descriptions and credits, and choose featured work. One uploaded file is shared across its selected categories.
- Choose **Arrange in** on the Projects screen, then use **Move to first**, **Move up** or **Move down** to set each category's order. Moves save immediately.
- Select a published video as the homepage showreel. Image projects do not become showreels.
- Update the profile, experience, qualifications, skills, tools and contact information.
- Correct page headings, introductions, service descriptions, homepage artwork text and footer copy through the **Site text** tab.

Published changes are read dynamically by the public website, so adding a project does not require a new deployment or change the portfolio URL. An empty project cannot be published.

To place a video in both **AI Video Production** and **Video Editing**, open **Edit project**, check both under **Categories**, then **Save and publish**. The video appears in both category filters and once in **All Projects**; it does not need another upload. Select at least one category.

Each category has its own arrangement. **All projects / homepage** controls the overall portfolio and homepage Selected work order; when featured work exists, the homepage selects only featured projects. The homepage showreel is chosen separately in Profile & CV. Existing single-category projects remain compatible and keep their category until you edit them. Drafts stay private; admin position numbers include drafts. Publication filters change which rows you see: up/down moves follow that visible list, while **Move to first** places the project first in the entire selected arrangement.

This version supports up to 150 projects. Online profile, project metadata and recent activity are kept below 750 KB in the Firestore document; videos and images are stored separately. A larger catalogue can move to per-project database documents without changing the public portfolio URL.

Fresh seed data contains two unpublished drafts: **AI Personal Introduction** and **Dog Video — AI Creative Showcase**. Existing production records are separate and are preserved when deploying this source. No video, portrait or CV is invented or included in the seed. Existing experience and educational details come from the supplied brief; no employment titles, client names, testimonials or performance figures are fabricated.

Removing a project removes it from the portfolio. Uploaded assets that are no longer referenced remain in storage until the owner removes them through the relevant service. The application does not automatically delete stored media.

## Public access and private administration

The public portfolio link gives visitors viewing access. It does not grant administrative privileges. There is no public registration page.

Production administration offers Google or email/password sign-in followed by a server-verified session. Only exact Firebase user IDs listed in `ADMIN_UIDS` are authorised. Signing in with any other account does not grant editing rights. Server endpoints check ownership before reading drafts or accepting changes. Admin pages are excluded from indexing, and client Firestore access is denied by `firestore.rules`.

Keep `.env.local`, service-account credentials, private keys, the Cloudinary secret and `.local/` out of source control. The supplied `.gitignore` excludes them. Do not put secret values in variables beginning with `NEXT_PUBLIC_`.

When production integrations are missing, administration remains locked. The public website can still display the supplied profile and an honest empty portfolio; this does not mean cloud storage, uploads or deployment have been configured.

## Configure Firebase for production

1. Use the supplied project, **utibe-paul-portfolio**. Its public browser settings are already included in `.env.example`, and `.firebaserc` selects the project for Firebase CLI.
2. Add the public settings to `.env.local` and Vercel. `npm.cmd run connect:firebase -- --public-only` copies the supplied browser settings into the ignored local environment file while preserving existing values. Public browser settings alone do not unlock administration.
3. Enable **Google** and/or **Email/Password** in Firebase Authentication. The application has no public registration screen.
4. Create the owner account manually in the Firebase console and copy its UID into `ADMIN_UIDS`. For this portfolio, keep only the owner's exact UID in that setting.
5. Create a Firestore database. Deploy the supplied `firestore.rules`, which deny direct browser reads and writes. The application accesses data through its authorised server endpoints.
6. Set the server-only `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` values using the selected service account. Preserve the private key’s line breaks; escaped `\n` sequences are also accepted.
7. Add the deployed domain to Firebase Authentication’s authorised domains and verify the owner can sign in on that domain.

Firebase service accounts are privileged. Use an account scoped to this project, and keep its credentials in your deployment platform’s secret settings. Do not commit the downloaded JSON key.

If you have downloaded a service-account JSON file, you can run:

```powershell
npm.cmd run connect:firebase -- "C:\path\to\service-account.json" meemeepaulo@gmail.com
```

This verifies the file's project and RSA key, checks Firestore access, finds or creates a passwordless owner record, and saves the exact owner UID and private server settings to `.env.local`. It prints no credentials, starts no build, and grants no additional administrator accounts. Google sign-in must be enabled for a passwordless owner record. Existing owner allowlists that do not match are left unchanged. Files and records in `.local/` are preserved; they are not automatically migrated into cloud storage. A dedicated server identity only needs Firebase Authentication Admin and Cloud Datastore User on this project.

Add `portfolio-realwork.vercel.app`, `localhost` and `127.0.0.1` to Firebase Authentication's authorised domains. Keep the existing `utibepaul.vercel.app` entry during the transition; do not remove other authorised domains. Domain entries contain no protocol, port or path. Keep Firebase's configured `authDomain` and exact owner UID unchanged. Set production `NEXT_PUBLIC_SITE_URL=https://portfolio-realwork.vercel.app` and deploy that configuration before using the new admin address. Its host-specific session requires signing in again. Deploy the supplied rules with `npx.cmd -y firebase-tools@latest deploy --only firestore:rules --project utibe-paul-portfolio` after signing Firebase CLI in. Set secrets in Vercel before the next production deployment; changing `.env.local` affects this laptop only.

## Configure private Vercel uploads

This remains an alternative provider and supports existing records. The current store is inactive and cannot deliver the owner's videos; its configured settings do not establish working media access. New Cloudinary uploads are the requested recovery path.

Create a **private** Blob store and connect it to this Vercel project. Store connections may supply the server-only `BLOB_READ_WRITE_TOKEN`, or the newer `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY` settings with OIDC credentials. This uploader supports both connection types. Vercel supplies rotating OIDC credentials to deployments that use that connection; local OIDC development also needs a current `VERCEL_OIDC_TOKEN` obtained through Vercel CLI. Keep every upload credential server-only. Pull new settings into a separate ignored file first, then merge them so existing Firebase secrets are preserved.

The owner requests a bounded upload destination, then uploads directly to the private store in chunks. The server verifies the file's reserved size, MIME type and actual file signature before registering it. Browser requests cannot choose arbitrary remote URLs. Draft files remain behind the same owner/published-media access check as every other upload. Public visitors cannot issue upload credentials or change records.

Private video responses support seek ranges, including suffix ranges, and reject invalid requests. Media responses are never publicly cached. Private Blob uploads accept MP4 files up to **500 MB per video** (500 × 1024 × 1024 bytes), using direct multipart uploads. Video upload credentials and completion verification share a four-hour deadline so slower connections have time to finish. Images and PDFs remain limited to 10 MB.

The per-video limit is separate from the hosting account's total storage allowance. Vercel Hobby includes **1 GB-month of storage**, measured as the monthly average across stored files, and 10 GB of Blob data transfer. Several large videos plus other files can exhaust the allowance. Access pauses when included usage is exhausted rather than adding usage charges; see [Vercel Blob usage and pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing). No paid plan is enabled by this application change. YouTube and Vimeo links remain available for work hosted elsewhere.

The configuration checker reports settings presence only. It accepts a loopback HTTP origin on this laptop; add `-- --production` when checking production settings to require HTTPS. A connected store still needs a real private upload, a signed-out access check and a video range check after deployment before online uploads are considered verified.

## Connect the existing Cloudinary account

The existing Cloudinary account was accessed with the owner's approval. Its existing credentials were saved to the ignored `.env.local` file and Vercel production settings, preserving Firebase and Blob configuration. No new API key was created. Read-only API ping and usage requests succeeded and reported the **Free** plan with exact limits of **104,857,600 bytes per video** and **10,485,760 bytes per image or raw file**. No paid plan was enabled. The deployed public alias reports Firebase configured and Cloudinary selected; the first owner upload is registered, attached to its published project and serving correct public video byte ranges.

The required settings are `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and the server-only `CLOUDINARY_API_SECRET`. Never commit these values or expose the secret through a `NEXT_PUBLIC_` variable. The updated dashboard selects Cloudinary for new uploads; existing Blob references retain their provider.

The browser uploads files directly to Cloudinary, with progress and cancellation. Videos up to 20 MB use one signed upload; larger videos use sequential 20 MB chunks. A regular upload's full asset response does not need a chunk completion flag. Chunked videos still require the final completion flag. Video bytes do not pass through Vercel's upload request body. The owner-only server reserves a destination and signs the parameters; a refresh signs that same destination and file metadata. Signatures last one hour, and the stored upload intent has a four-hour completion deadline. Both paths register media only after the server verifies the signature and the actual asset's destination, size, format, resource type and authenticated delivery mode.

The server reads the account's actual limits through the Cloudinary Admin API and caches them for five minutes. The video cap is the lower of that account allowance and **500 MB** (500 × 1024 × 1024 bytes). If the lookup fails or omits valid limits, the application uses a 100 MB video fallback. Images and PDF CVs are capped at 10 MB or a smaller account limit. The dashboard displays the selected account limit. Cloudinary's Free plan currently permits 100 MB videos; chunking does not increase that limit. See [Cloudinary's plan comparison](https://cloudinary.com/pricing/compare-plans). No account upgrade is part of this setup. The isolated local uploader retains its 100 MB video limit.

Uploaded assets use **authenticated delivery**. The application's media route checks owner access or a published reference before streaming the file, preserves video seek ranges and keeps permanent signed Cloudinary URLs on the server. Playback can consume both Cloudinary delivery allowance and hosting bandwidth. The first real upload and its public range delivery are verified. Browser playback, audio decoding, interactive seeking, draft privacy and unpublication still need checking; metadata and HTTP checks do not establish those browser workflows.

The owner has replaced [AI Personal Introduction](https://portfolio-realwork.vercel.app/portfolio/ai-personal-introduction). Verify its browser playback and seeking, then open each remaining existing project, select a phone original within the connected account's 100 MB limit and save. Existing titles, descriptions and publication settings can be retained. The blocked Blob originals have not been migrated or deleted; no recovery of their bytes is claimed. PDF delivery may additionally require enabling Cloudinary's Free-account PDF/archive delivery setting; that delivery has not been verified.

YouTube and Vimeo links use those platforms’ access settings. Uploading a link to a draft here does not change the video’s visibility on its original platform.

## Contact enquiries

Clickable email, WhatsApp and LinkedIn links work using the owner’s configured profile.

The form validates its fields and includes basic spam controls. To deliver enquiries through Resend, configure `RESEND_API_KEY` and `CONTACT_FROM_EMAIL`, using an authorised sender. Without email delivery configuration, the form provides a validated email-app fallback. It does not claim an email was delivered when it was not.

## Deploy on Vercel

1. Connect the project’s source repository to your Vercel account and select the Next.js framework.
2. Add the production variables listed in `.env.example` to Vercel’s environment settings. Never enable `PORTFOLIO_LOCAL_MODE` for a public deployment.
3. Set `NEXT_PUBLIC_SITE_URL=https://portfolio-realwork.vercel.app` for this portfolio. This supplies the canonical metadata, sitemap URLs and sharing previews, and is the exact origin required by admin requests.
4. Complete Firebase and either private Vercel Blob or Cloudinary configuration, then run the checks below.
5. Deploy to the existing `utibepaul` Vercel project and verify the selected `portfolio-realwork.vercel.app` domain. Once the new canonical deployment is verified, redirect the legacy `utibepaul.vercel.app` hostname to it.
6. Verify the public URL, owner sign-in, an actual upload and the published result from a separate signed-out browser.

The permanent link is ready only after deployment succeeds and the public site has been verified. Changing content through the dashboard then preserves that URL. Account sign-in, credentials, domain availability and any billing choices require the account owner’s participation.

## Development and validation

```sh
npm run check:config
npm run typecheck
npm test
npm run build
```

Run `npm start` to serve a successful production build locally. See `DEVELOPMENT-CHECKLIST.md` for the remaining functional, privacy and launch checks. A command listed here is an instruction, not a claim that it has passed.

The main source areas are:

| Location | Purpose |
| --- | --- |
| `src/app/(public)/` | Home, About, Portfolio, Expertise and Contact pages |
| `src/app/admin/` | Owner sign-in and dashboard |
| `src/app/api/` | Session, project, upload, media and contact endpoints |
| `src/components/public/` | Public navigation, video player, gallery and form |
| `src/lib/` | Data models, validation, authentication and storage integrations |
| `firestore.rules` | Denies direct client Firestore access |
| `.env.example` | Configuration names, with no real credentials |
| `.local/` | Ignored local development data and uploads |

## Reference documentation

- [Next.js installation and system requirements](https://nextjs.org/docs/app/getting-started/installation)
- [Firebase session cookies](https://firebase.google.com/docs/auth/admin/manage-cookies)
- [Firestore security rules](https://firebase.google.com/docs/firestore/security/rules-conditions)
- [Cloudinary upload signatures](https://cloudinary.com/documentation/authentication_signatures)
- [Cloudinary media access controls](https://cloudinary.com/documentation/control_access_to_media)
