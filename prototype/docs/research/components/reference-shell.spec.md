# ReferenceShell and identity/preview sections

## Evidence
DesignMD reference SSR is available. Its CSS chunks and live browser return403; screenshot parity and runtime interactions unverified. Use factual LaundryMoe content; reproduce the reading/preview/export pattern, not Linear brand assets.

## Foundation
React18+Vite existing MPA. Inter local font. Documentation palette light warm #faf9f6/#fff/#252422/#817e77, brand accent#e60023. Dark documentation mode uses neutral surfaces and same red accent. Theme persisted with localStorage, guarded errors. No product dark scheme claimed.

## Target
`brand guideline/reference.tsx`, `styles.css`, `components/IdentityPlayground.tsx`, `components/ComponentPreview.tsx`. Keep existing gallery HTML entry. Existing content routes query doc=design|brandguideline and section hash.

## Structure and behavior
- 64px adapted sticky nav (reference SSR is56px), constrained1152px, brand left, two document links center, theme/Markdown download right, mobile drawer below760.
- 8px palette stripe; brand title and tags, introduction; active filename metadata.
- Hero preview from existing local campaign illustration, lightweight browser chrome. Links jump to preview/gallery.
- Design page: token scope+table, export panel, collapsed live component gallery, canonical Markdown reader.
- Brand page: identity playground with Default/Dark/Tinted and clearspace toggle, canonical Markdown reader.
- Reader two columns above900px: flexible content +238px sticky aside (220px at narrower desktop) with TOC and actual MarkdownActions. TOC state scroll-driven; clicking scrolls to section and updates URL hash. Document switching updates query, removes old hash, scrolls top. Back/forward and direct URL supported.
- Gallery resize messages accepted only same origin and from its contentWindow; bound600..12000.
- Identity uses reconstruction logo-reference.svg and original art assets with explicit provenance; not marked approved artwork.
- Below760px horizontal document switcher/mobile drawer; same actions reachable; no page overflow at390px.
- Footer crosslink to other document and version/date. Print view hides interactive chrome and displays reader.

## QA
1440/768/390 layouts; actual clipboard, Markdown byte equality, export scopes/formats/downloads, deep links, popstate, theme persistence, iframe stepper and modal, browser console and failed assets; npm run build.
