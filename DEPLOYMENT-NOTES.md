# Deployment and runtime notes

## Published Cloudinary and preview update — 1 December 2026

Vercel built source `a44344b` (implementation commit `1d407b5`) in **41 seconds** as deployment **`dpl_GscC4kSVk7zPVehsfhfQjnuNSYB3`**. The candidate reached READY, passed all **10 staged HTTP checks** and was promoted successfully to **https://utibepaul.vercel.app**. All 55 unit tests and TypeScript validation passed. No local production build, real Cloudinary upload or cloud migration was performed for this update.

The public alias passed **14 HTTP checks without authentication or a protection bypass**: six HTML routes and the public API returned 200; the API preserved eight published projects; admin status reported Firebase configured and Cloudinary selected; anonymous and forged-session admin-data requests returned 401; four anonymous mutation/signing/completion requests returned 401, including Cloudinary sign and completion. These checks verify availability, selected configuration and the tested access boundaries, not successful media transfer.

New video uploads use signed, direct Cloudinary chunks with a reserved destination, refreshable one-hour signatures and a four-hour intent deadline. Completion verifies the actual authenticated asset before registration. The dashboard reads the account limit, capped at 500 MB per video; the fallback is 100 MB when valid account limits are unavailable. Cloudinary Free currently permits 100 MB per video, and chunking does not bypass that cap. Images and PDFs remain at most 10 MB. No paid plan is enabled.

The release adds admin project-cover and **Preview work** controls without changing publication status. Retry/error handling has been added to previews and the public uploaded-video player. The guarded media route preserves range handling and keeps permanent signed delivery URLs on the server. The final owner browser check was blocked by automatic review reporting a usage limit before opening `/admin`; it did not report an unsafe action or observe an application failure. The deployed preview/uploader UI, real Cloudinary delivery, seeking, draft privacy and unpublication remain unverified.

The owner signed in to the existing Cloudinary account and explicitly approved use of its existing key. `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` were saved to ignored `.env.local` and Vercel production settings, preserving Firebase and Blob settings. No new key, GitHub OAuth email grant or paid plan was used. Read-only API ping and usage succeeded: the account is **Free**, with a video maximum of **104,857,600 bytes (100 MB)** and image/raw maxima of **10,485,760 bytes (10 MB)**. The application's dynamic 500 MB ceiling does not change this account cap. Real media transfer, delivery and deployed owner interaction remain unverified.

### Current Blob access failure and preserved work

Read-only diagnosis found eight published projects and nine registered video uploads. The private Blob store reports `BillingStateInactive`, nine blobs and approximately 1.03 GB stored. A private SDK read of the first 64 bytes returned HTTP 403; the public media route returned HTTP 502. Existing project metadata, publication settings and uploaded originals have been preserved. The failure is not resolved by changing the application provider alone.

The original videos are on the owner's phone. Blob-to-Cloudinary migration cannot read the blocked originals, and laptop copies are not currently available. The owner needs to re-upload phone originals within the connected 100 MB video limit and replace the video fields of the existing projects. Existing blocked Blob references remain. No temporary cloud media test, Blob deletion, migration, paid upgrade or successful playback recovery is claimed. PDF CV delivery also remains unverified and may require the Free-account PDF/archive delivery setting.

## Earlier 500 MB upload release — 30 November 2026

Source `b0a3bad` was built and published as production deployment `dpl_HXgaxkiUX9Ch7bh7kra1pWjNQLjh`. Twelve staged HTTP checks passed before promotion; the same checks passed at **https://utibepaul.vercel.app** without authentication or a protection bypass. The signed-in project editor visibly shows **MP4 · up to 500 MB**. All 41 unit checks and TypeScript validation passed. No real 500 MB transfer was performed, and the hosting plan's shared storage allowance remains unchanged.

## Published release — 30 November 2026

The owner completed the local production build with Next.js 16.4.6. Following explicit publication approval, Vercel CLI built source commit `a1d3e62` as production deployment `dpl_A1cwKH9U2xmW1Wckdus6Ua4j2KT9`. The cloud build completed in 1 minute 4 seconds, with 19 seconds of post-build work. The candidate reached READY, passed 12 HTTP checks and was promoted successfully to **https://utibepaul.vercel.app**.

The public alias passed the same 12 checks without authentication or a protection bypass: public pages and the admin sign-in shell returned HTTP 200; the portfolio API returned zero published projects; admin status reported Firebase configured and private Blob storage; anonymous and forged-session admin-data requests and anonymous empty project/upload-signing requests returned HTTP 401. A signed-out browser review confirmed the homepage layout and the enabled Google and owner email/password sign-in controls.

`robots.txt`, `sitemap.xml` and `opengraph-image` also returned HTTP 200. Robots and sitemap used the canonical public domain and excluded admin routes; `/admin` HTML included `noindex`. A deployment-scoped scan of the preceding 30-minute runtime log window returned zero error/fatal records and no additional result page.

This was a CLI deployment. No Git repository connection or automatic Git deployment workflow was configured. The dedicated Firebase server identity, exact owner UID, deny-all browser Firestore rules and private Vercel Blob settings were configured. At that release Cloudinary was an optional provider; the current published release selects the connected Cloudinary account for new uploads.

At this earlier release, actual owner sign-in and the first production media upload, draft access, playback, publication and unpublication were unverified. No temporary cloud upload, content creation or deletion tests were performed. Configuration and HTTP availability checks did not establish that those full workflows had passed.

## Earlier runtime compatibility fix

The first Vercel deployment built successfully but returned HTTP 500. Runtime logs showed `ERR_REQUIRE_ESM`: `jwks-rsa` loaded the ESM-only `jose` 6 through CommonJS during Firebase Auth initialization.

The npm override scopes `jose` 5.10 to `jwks-rsa`, preserving the Firebase Admin version and authentication checks. This follows the workaround acknowledged in [Firebase Admin issue 3181](https://github.com/firebase/firebase-admin-node/issues/3181). Node 24 is pinned to match the tested local LTS runtime.

`tests/server-runtime.test.ts` disables Node's native `require(esm)` interoperability, imports Firebase Auth, resolves a generated RSA signing key through the actual JWKS client, and verifies a signed token. It does not require credentials or network access.

Public visitors have no editing access. Production administration remains locked if its owner configuration is missing. Keep the scoped dependency override and Node runtime pin when updating packages; the published release includes this compatibility fix.
