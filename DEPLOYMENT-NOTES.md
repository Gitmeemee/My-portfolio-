# Vercel runtime compatibility

The first Vercel deployment built successfully but returned HTTP 500. Runtime logs showed `ERR_REQUIRE_ESM`: `jwks-rsa` loaded the ESM-only `jose` 6 through CommonJS during Firebase Auth initialization.

The npm override scopes `jose` 5.10 to `jwks-rsa`, preserving the Firebase Admin version and authentication checks. This follows the workaround acknowledged in [Firebase Admin issue 3181](https://github.com/firebase/firebase-admin-node/issues/3181). Node 24 is pinned to match the tested local LTS runtime.

`tests/server-runtime.test.ts` disables Node's native `require(esm)` interoperability, imports Firebase Auth, resolves a generated RSA signing key through the actual JWKS client, and verifies a signed token. It does not require credentials or network access.

Firebase and Cloudinary production configuration is still required before online owner uploads are available. Public visitors have no editing access, and unconfigured production administration remains locked.
