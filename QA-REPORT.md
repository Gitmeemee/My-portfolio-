# Verification record

## Owner completion and published video delivery — 1 December 2026

- The owner reported completing the new category/order checks on their phone. A subsequent read-only public API check confirmed **AI Personal Introduction** belongs to **AI Video Production** and **Video Editing**, and is first in both arrangements. The catalogue still contains eight published projects; the category counts are three AI videos, five cinematic films and one Editing membership, with the shared project appearing once in All Projects.
- All **eight published video references now use Cloudinary**, with zero published Blob references. Each public media route returned HTTP 206, `video/mp4`, an exact 64-byte range and an MP4 `ftyp` header. The checked projects were AI Personal Introduction; Dog Video — AI Creative Showcase; Animal short Drama; Movie🎥🍿; Words of affirmation; Faith-Based Brand Communication; FILMS; and First project on Openai.
- The delivery checks used bounded byte ranges without downloading full videos, creating sessions, uploading files or editing cloud content. These observations verify the saved category changes and public file delivery. Phone controls are owner-reported; browser picture/audio decoding was not visually observed by the agent. Existing Blob assets were not deleted or copied.

## Multiple categories and manual category order — 1 December 2026

- Project editing now offers category checkboxes. At least one unique, recognized category is required. One project can appear under multiple category filters using the same media reference; All Projects contains it once. Existing single-category records are presented compatibly without a database migration.
- The admin Projects screen adds **Arrange in**, **Move to first**, **Move up** and **Move down**. Each category has an independent arrangement; the overall order controls All Projects and homepage Selected work. A global reorder preserves every category's previous visual order, including legacy records and tied positions. Publication filters do not discard hidden projects from the reorder request. Up/down follows visible neighbors, while Move to first targets the whole selected arrangement.
- Server validation requires the exact current set of project IDs in the chosen scope. Category changes append new memberships and remove obsolete ranks; ordinary edits preserve the latest server positions rather than trusting stale client ranks. Legacy editor payloads retain existing memberships when their primary category is unchanged. Owner authentication, origin checks, published-only visibility and media references are preserved.
- All **72 unit tests and TypeScript validation passed**. The 14 organization regressions cover legacy compatibility, multiple membership without duplication, independent category/global orders, tied positions, input immutability, unchanged drafts/media, stale ID lists, rank tampering and bounded validation. No local build or cloud test-content write was run.
- Source **`5369689`** passed Vercel's cloud build in **53 seconds** as production deployment **`dpl_HEwj1RAwafxSSggvET9b5U3u5Ee3`**. All **11 staged HTTP checks passed**, and this exact build was promoted to **https://portfolio-realwork.vercel.app**. The public alias then passed **15 HTTP checks without authentication or a deployment-protection bypass**, including rejection of anonymous reorder requests.
- A read-only comparison with the earlier public snapshot confirmed all eight existing projects, their content/media references, profile and global order are unchanged. Existing categories are presented as compatible nonempty arrays. An anonymous request explicitly naming a category at `/api/admin/reorder` returned 401. No cloud content writes, uploads or sessions were created during verification. Actual owner checkbox/save and rearrangement interactions on a phone have not been observed.

## Portfolio Realwork address — 1 December 2026

- The owner's requested **portfolio-realwork.vercel.app** was added successfully to the existing **utibepaul** Vercel project. Vercel reports the free platform-managed domain is configured correctly and verified. The unavailable `portfolio.vercel.app` name was not reassigned.
- Firebase Authentication now authorizes the exact new hostname, preserving every existing authorized domain. The configured Firebase auth host, exact owner UID, identity providers and server credentials were unchanged; no users or keys were created.
- Production and ignored local `NEXT_PUBLIC_SITE_URL` now select **https://portfolio-realwork.vercel.app**. Only that Vercel setting was changed. The production configuration check passed with Cloudinary selected, and both private local configuration files remain Git-ignored.
- Source **`a24c3c8`** passed Vercel's cloud build, including TypeScript validation, in **33 seconds** as production deployment **`dpl_GWqYkB2yACgPVYwfKxqhf4ymDjR2`**. All **10 staged HTTP checks passed** through normal CLI access. This exact build was promoted, and **https://portfolio-realwork.vercel.app** passed **14 public HTTP checks without authentication or a protection bypass**, preserving all eight published projects and rejecting anonymous admin mutations. No local build was run. This release changes domain configuration and documentation; the previous 58 unit tests were not repeated for these configuration-only changes.
- **Eight additional domain checks passed**: all 13 sitemap URLs use the new hostname; robots and sharing-image URLs use it; the new admin signing endpoint rejects the old Origin with 403; an existing published Cloudinary video returns a correct 64-byte MP4 range with 206; and the legacy homepage, admin page and a project path with a query string redirect with 308 to their matching new URLs. No sessions, uploads or project writes were created by these checks.
- The source configuration example and current README links use the new hostname. The old `utibepaul.vercel.app` hostname is a permanent 308 redirect to the new address. The existing Vercel project and free hosting plan are retained; no domain purchase or paid upgrade was performed.
- Sessions are host-specific: the owner must sign in again at the new `/admin` address. Actual owner sign-in, upload and browser playback at the new hostname are not established by configuration checks.

## Small-video completion correction — 1 December 2026

- The owner reported **Cloudinary has not confirmed the complete video upload**. Read-only checks found the selected `1472593.mp4` file was **15,051,722 bytes**, present in authenticated Cloudinary storage with its exact expected size, but not registered in the portfolio. Three existing attempts had this state. The earlier 42,376,475-byte replacement was registered successfully. No asset was changed or deleted during diagnosis.
- The client sent every video through the chunked path and required `done: true`, including files fitting within one chunk. Videos up to the configured chunk size now use a regular signed upload and validate its full asset response without requiring a chunk-only completion flag. Larger videos retain sequential chunks and the strict final `done: true` guard. Both paths still require owner-only server completion, response signature validation and an exact authenticated-asset check against the reserved upload intent.
- All **58 unit tests and TypeScript validation passed**, including regressions for the observed 15,051,722-byte file size, the exact 20 MB boundary and rejection of incomplete chunked responses. These use mocked provider responses; no new cloud test file was uploaded. No local build was run.
- Source **`ba3d9d4`** passed Vercel's cloud build in **38 seconds** as staged production deployment **`dpl_DFUbYAV2bs1qrsrw9pVYVDtGiQSw`**. All **10 staged HTTP checks passed** through normal Vercel CLI access. This exact production build was promoted to **https://utibepaul.vercel.app**, which passed **14 HTTP checks without authentication or a protection bypass**, including anonymous rejection at both Cloudinary upload endpoints. All eight published projects remained present. These checks did not create sessions, uploads or project edits.
- The selected file has not been attached to a project automatically: diagnosis does not identify the owner's unsaved project selection. Existing uploaded assets and project content are preserved. The owner must reload the updated dashboard, select the file again and save the intended project. A real upload through this corrected path remains to be confirmed.

## Published Cloudinary and project-preview update — 1 December 2026

- All **55 unit tests** and TypeScript validation passed for the integrated update. Vercel's production cloud build also passed in **41 seconds**. The new tests use metadata and pure upload helpers; no Cloudinary media upload, migration or playback test was performed during release validation. The owner's subsequent real upload is recorded separately below. No local production build was run for this update.
- Source now supports signed, direct browser video uploads in 20 MB chunks, progress and cancellation, final-response validation and signature refresh for the same reserved destination. The server persists four-hour upload intents, verifies completion against the actual authenticated Cloudinary asset and rejects mismatched metadata.
- Account limits are read through Cloudinary's Admin API, cached for five minutes and capped at the application's 500 MB video ceiling. A missing or failed limit lookup falls back to 100 MB for video; images and PDFs remain at most 10 MB. A 500 MB upload is supported only when the connected account allows it. Chunking does not bypass Cloudinary's Free-plan 100 MB cap. No paid plan or paid feature was enabled.
- The release adds a saved-media preview from the admin project cover and **Preview work**, with video controls, retry/error states, an original-file link and draft/public status. Opening a preview does not publish work. The updated preview has not been verified in a deployed browser.
- The media route now handles missing Cloudinary configuration, fetch failures and invalid/unsatisfiable ranges explicitly. The public uploaded-video player provides an unavailable/retry state. Source and unit checks alone do not establish successful real Cloudinary delivery or seeking; subsequent public range checks are recorded below.
- The owner successfully signed in to the existing Cloudinary account. With explicit approval, its existing key was saved securely in ignored local settings and Vercel production settings, preserving Firebase and Blob configuration. No new key or paid plan was created, and no GitHub OAuth email grant was used. No credentials are recorded here.
- Read-only Cloudinary API ping and usage checks succeeded. The account reports **Free**, with `video_max_size_bytes: 104857600` and image/raw limits of `10485760` bytes. Its actual current video cap is **100 MB**. The dynamic application ceiling of 500 MB does not increase this account allowance.
- Vercel production candidate **`dpl_GscC4kSVk7zPVehsfhfQjnuNSYB3`**, built from source **`a44344b`** (implementation commit `1d407b5`), reached **READY**. Its **10 staged HTTP checks passed**, and this exact deployment was promoted successfully to **https://utibepaul.vercel.app**.
- The public alias passed **14 HTTP checks without authentication or a deployment-protection bypass**: six HTML pages returned 200; the public API returned 200 with all eight published projects; admin status reported Firebase configured and Cloudinary selected; anonymous and forged-session admin-data requests returned 401; all four anonymous mutation/signing/completion requests returned 401, including the new Cloudinary sign and completion endpoints.
- The final owner-preview browser check was blocked by automatic review reporting a **usage limit before `/admin` was opened**. This was a tooling limit, not an unsafe-action determination or an observed application failure. The deployed preview modal, uploader appearance and playback were not visually observed after deployment.
- The owner's first real Cloudinary upload, saved published reference and public byte-range delivery are verified below. Browser playback/audio decoding, interactive seeking, draft access and unpublication remain **unverified**. No temporary cloud media was created, uploaded, migrated or deleted, and no paid plan was enabled.

### First real Cloudinary replacement — 1 December 2026

- After the owner reported uploading a video, read-only Firestore and Cloudinary checks found one registered Cloudinary video attached to the published **AI Personal Introduction** project. Its saved size and provider size both equal **42,376,475 bytes**, its format is MP4 and its delivery type is authenticated.
- The public project at **https://utibepaul.vercel.app/portfolio/ai-personal-introduction** returned HTTP 200 without authentication.
- The public media route returned HTTP 206 and `video/mp4` for all three bounded requests, with exact `Content-Range` and body lengths: `0–65535/42376475` (65,536 bytes, valid MP4 `ftyp` header), suffix `42310939–42376474/42376475` (65,536 bytes), and `100000–100127/42376475` (128 bytes). No full video download was performed.
- Verification did not change projects, publication settings or stored assets, and created no owner session or test upload. These results establish the saved replacement and public range delivery; browser frame/audio decoding, interactive seeking and the deployed admin preview were not observed.

### Existing production videos: read-only diagnosis

- The portfolio contains **eight published projects** and **nine registered video uploads**. These records were preserved; no project content, stored original or publication setting was changed during diagnosis.
- Vercel's store metadata reports a private Blob store with **BillingStateInactive**, nine blobs and approximately **1.03 GB** stored. An authenticated SDK request for the first 64 bytes returned HTTP 403, while the public media endpoint returned HTTP 502. This establishes a current storage-access failure; the earlier successful configuration and page checks did not test this condition.
- The earlier admin project-list thumbnail was a noninteractive element, separately explaining why selecting it did not open a preview. The published update adds the preview controls described above; their deployed interaction remains unverified.
- The owner's original videos are on their phone, not available as laptop files. Migration from the inactive store cannot proceed while Blob reads are denied. The owner has replaced **AI Personal Introduction**; the remaining projects need phone originals within the connected 100 MB video limit. No transfer, deletion or restoration of Blob bytes has been performed; remaining blocked Blob references and original stored assets are preserved.

The sections below are historical checks of earlier releases. Their passing HTTP/configuration results are not evidence that current media playback works; the Cloudinary release's actual checks and remaining limits are recorded above.

## 500 MB video upload update — 30 November 2026

- Source `b0a3bad` passed Vercel's production build and was deployed as `dpl_HXgaxkiUX9Ch7bh7kra1pWjNQLjh`. All 12 staged HTTP checks passed; the same build was promoted to `https://utibepaul.vercel.app`, which passed the same 12 checks without authentication or a deployment-protection bypass.
- The existing owner session opened the updated live workspace successfully. Opening a blank project form showed **MP4 · up to 500 MB**. No project was saved or file uploaded during this browser check; the owner's original open form was preserved.
- Private Blob videos now accept up to 500 × 1024 × 1024 bytes per file. Browser validation, server upload intents, signed upload constraints and completion validation use the same shared policy. The editor displays **500 MB** and explains that the total storage allowance is separate.
- All 41 unit checks and TypeScript validation passed. The added boundary check uses file metadata only: a video above the old 100 MB cap and a video exactly at 500 MB are accepted, while one byte over 500 MB is rejected by browser, intent and completion validation. No large test file was allocated or uploaded.
- Direct multipart uploads remain enabled. Video upload intents and their scoped credentials share a four-hour expiry, allowing slower connections to complete. Other upload types retain their one-hour expiry and 10 MB limits.
- At this release, local and Cloudinary single-request uploaders retained 100 MB video caps, enforced in browser and server. This release selected private Blob storage; the Cloudinary release above replaces the single-request video flow.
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

These historical results verified public availability and the tested unauthorised-access boundaries at release time. They did not verify the owner's production sign-in, media upload, delivery or publishing workflow; those checks were pending at that point.

## Earlier admin setup — 30 November 2026

- 40 unit checks and TypeScript validation passed. The production dependency audit reports zero vulnerabilities.
- Google and email sign-in are enabled for `utibe-paul-portfolio`; the public website, localhost and loopback sign-in domains are authorised.
- The exact owner account exists and is enabled. Its UID is kept in private configuration.
- The dedicated server identity has only Firebase Authentication Admin and Cloud Datastore User roles. Its private key is excluded from Git and deployment file uploads, and production credentials were saved as Vercel server settings.
- Firestore rules were deployed. A real unsigned database request was denied; the server credential can read the portfolio document.
- A private Vercel Blob store is connected, and its credential successfully listed store metadata. Both current store credentials and OIDC connections are supported by the uploader.
- The owner completed the local build, and the later explicit publication approval permitted the cloud deployment recorded above.

The proposed temporary cloud write/upload tests were blocked by automatic approval review because that exact test-data creation/deletion was not approved. No temporary cloud upload, content-write or deletion tests were run. At that point, actual owner sign-in, upload, playback and publishing through the updated production UI remained to be verified.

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

- Deployment, promotion, public-alias HTTP checks, account connection, the Free plan's actual 100 MB video allowance and the first real replacement's registered upload and public byte-range delivery are verified. Complete the owner browser checks below.
- Open the deployed preview from the admin cover and **Preview work** button; verify keyboard dismissal, focus return, retry states and phone layout.
- Verify browser playback, sound and interactive seeking for **AI Personal Introduction**, then replace remaining blocked videos from the owner's phone. Verify draft privacy and unpublication from a signed-out browser when the owner is ready to change those settings.
- Check the updated mobile editor, profile/site-text corrections, portrait and PDF CV upload.
- Confirm Cloudinary's Free-account PDF/archive delivery setting before claiming working CV delivery; no PDF delivery test has passed.
- Optional Resend sender configuration, or continued use of the tested email-app fallback.
- Confirm the existing project metadata and order remain intact after replacing the blocked media references. A fresh seed's two draft names do not describe the current production catalogue.

Production administration fails closed when its owner configuration is absent. No private credentials or QA account are committed. Dashboard content updates use the same public portfolio URL. The first Cloudinary replacement is saved, published and serving correct byte ranges; browser playback and the remaining replacements still need verification.
