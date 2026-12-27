# PWA verification

Run `npm run build`, then `node scripts/pwa.test.mjs`. The test file uses Node's built-in test/assert/VM APIs and executes the production service worker against simulated CacheStorage, fetch, and lifecycle events. No additional dependencies or package scripts are required.

Seven scenarios pass:

1. Installation precaches every existing built shell file, including the bundled variable font and generated WebP artwork.
2. Activation deletes older LaundryMoe caches, preserves unrelated caches, and claims clients.
3. Only an explicit `SKIP_WAITING` message requests activation of a waiting worker.
4. Navigation returns the network response, falls back to the cached application when offline, and returns an error response if no fallback exists.
5. Icons, font, manifest, and generated artwork are served from cache without a network request while offline.
6. Newly fetched successful assets enter the cache; unsuccessful responses do not.
7. API/media paths, cross-origin requests, non-GET methods, and unrelated paths bypass worker interception.

The cache revision is deliberately not fixed in the assertions. The tests use the assets from the latest build and verify that each precache path exists. The final production build contains 26 shell entries, including the local Inter font and all16 generated WebP illustrations. All seven scenarios pass against this build.

These checks simulate worker behavior. Browser rendering, actual installation/update lifecycle, browser storage behavior, and airplane-mode interaction remain unverified because this environment denies local listening sockets and Chromium's required `setsockopt`/`shutdown` operations. Cached Chromium and system Chromium both terminate before rendering, including pipe transport and no-sandbox/single-process launch options. No browser completion is claimed.

In this sandbox, execute the file directly to see all seven Node test results; the isolated `node --test` launcher reports only a file-level pass because child-process transport is restricted.
