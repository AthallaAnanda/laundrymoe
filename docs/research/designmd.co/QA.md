# LaundryMoe design library — QA

Date: 20 October 2026.

## Delivered scope

- Two interactive documents: `design.md` (10 sections), `brandguideline.md` (9 sections).
- Eight new React components including ReferenceSite shell: TokenTable, TokenExporter, DocumentViewer, DocumentNavigation, MarkdownActions, IdentityPlayground, ComponentPreview, ReferenceSite.
- Three grouped implementation specs: reference shell/identity/preview; token panels; document viewer/navigation/actions. Two independent component-builder agents implemented the token and document groups after receiving their full persisted contracts.
- Ten original application components reused: Button, StatusPill, Sheet, TopBar, BottomNav, SectionTitle, HomeServiceRail, ServiceArt, BookingProgress, QuantityStepper.
- Zero external reference assets downloaded. Existing LaundryMoe font, WebP illustrations, banner and the previously reconstructed reference SVG are reused. Dependencies added: react-markdown and remark-gfm.
- Twelve implementation screenshots, including full-page desktop/mobile and component-gallery captures, under `docs/design-references/designmd.co/`.

## Build

- `npx tsc --noEmit`: passed.
- `npm run build`: passed, including TypeScript, Vite multi-page output, startup assets and PWA asset generation.
- Production outputs include both `dist/brand guideline/index.html` and `components.html`.

## Browser checks

Playwright Chromium headless, development server 5173 and production preview 4173. Clipboard permissions enabled for actual clipboard verification. Reduced motion enabled to make state/scroll checks deterministic.

All 15 check groups passed in development and production:

1. Desktop renders without horizontal overflow.
2. HEX copy writes the expected value to the actual clipboard.
3. Customer/brand/home scope isolation, CSS/Tailwind/JSON content, JSON download name and parsed values.
4. `design.md` source, raw mode, clipboard and downloaded bytes match exactly.
5. TOC click changes hash and scroll; active section updates independently when scrolling.
6. Direct section URL reload positions the intended heading.
7. Brand route, default/dark/tinted/horizontal variants, safe-space toggle, correct brand Markdown download and valid SVG download.
8. Documentation theme persists through reload.
9. Original React stepper input changes, progress advances, navigation changes, Sheet opens and closes via Escape, iframe auto-resizes and mobile-width toggle works.
10. Browser Back/Forward restores the correct document.
11. Both documents at 768px without horizontal page overflow.
12. Both documents at 390px without horizontal page overflow.
13. Both documents at 320px without horizontal page overflow.
14. Mobile menu switches document; mobile TOC navigates and closes.
15. Zero JavaScript page errors and zero failed same-origin asset responses.

## Visual / print checks

- Inspected desktop, mobile, dark-theme, reader/table and original-component screenshots.
- Fixed SVG symbol rendering by preventing asset data-URI inlining (`?no-inline`); external same-origin SVG use is retained in production.
- Fixed combined root scroll padding/heading margin so TOC navigation clears the sticky header correctly.
- Main-reader print generated a valid 253,559-byte, eight-page A4 PDF in the browser. Interactive chrome is hidden and document text remains printable.

## Known limits

- Browser and CSS requests for the original DesignMD URL return 403. The source page's server-rendered HTML was readable; topology and declared styles are documented, but side-by-side pixel-perfect matching and its complete runtime interaction sweep could not be verified. Screenshots are of the LaundryMoe implementation, not falsely labeled as original references.
- The latest octopus logo is a reconstruction of the supplied picture. Exact master SVG/PNG is still required for production artwork. This provenance is visible in the website and downloadable brand guideline.
- Scope focuses on customer UI; staff workspace has separate context-specific rules.
- Documentation dark mode is a reading preference, not a new customer-app theme. Backend, account and transaction workflows are not part of the reference site.
