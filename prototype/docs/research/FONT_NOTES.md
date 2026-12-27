# Customer typography and offline assets

The planned Manrope face could not be acquired in this environment: it is absent from system fonts, hidden npm/pnpm package files and the available browser font caches, and direct font-host DNS is unavailable. The customer theme uses bundled **Inter** as its offline fallback instead. No external font service is required at runtime.

- File: `src/assets/fonts/inter-latin-variable.woff2` (48,256 bytes), copied without modification from a locally cached Inter webfont.
- Format: WOFF2; variable `wght` axis 100–900, default 400.
- Coverage: every printable ASCII character U+0020–U+007E; Latin-1 and UI punctuation including en/em dashes, curly quotes, bullet and ellipsis. Indonesian service labels, addresses and rupiah text are supported. This is the Latin subset; additional writing systems need additional subsets.
- License: SIL Open Font License 1.1, copied to `src/assets/fonts/OFL.txt` from the cached official `@fontsource-variable/inter` package license, crediting the Inter Project Authors.
- Verification: native Node Brotli decoding and direct WOFF2 `fvar`/`cmap` inspection, cross-checked with `fc-scan`. FontTools is unavailable locally, so it was not used.

CSS imports the font through Vite with `font-display: swap`; Vite generates a hashed asset URL. A hardcoded HTML preload is deliberately omitted so that its path cannot diverge from Vite's emitted filename. The production PWA asset preparation recursively includes every built asset, including fonts and generated illustrations, in the service worker shell cache.

PWA icons use the exact washing machine and folded fabric mark from `BrandLogo`, in brand red `#CC291F` and white. PNG icons include the canvas `#F0F3F1` behind the 3/48-unit SVG padding. Regenerate them deterministically with `node scripts/pwa-assets.mjs --generate-icons` using ImageMagick's SVG renderer; production builds use the checked-in PNG files and need no renderer. The build emits a cache revision derived from the shell file contents, preserving the existing update message and activation flow.
