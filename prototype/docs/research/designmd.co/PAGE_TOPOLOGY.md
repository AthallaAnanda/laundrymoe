# DesignMD reference → LaundryMoe documentation

Reference: https://www.designmd.co/d/linear.app. Scope: adapt its document detail pattern to LaundryMoe; content and application previews stay LaundryMoe.

## Evidence and limits

- Full server-rendered HTML was retrieved through webfetch during planning. Main browser and CSS requests currently return 403. Browser MCP additionally expects an unavailable Chrome path; existing Playwright Chromium can be used directly for local QA.
- No reference computed-style screenshot or live interaction measurement is claimed. Values below are evidenced by SSR classes and inline declarations; remaining choices are implementation decisions, not measured pixel-perfect parity.
- No Linear imagery, brand, account, payments, or catalogue content belongs in the LaundryMoe adaptation.

## Reference topology from SSR

1. Sticky 56px header, constrained `max-w-6xl`, horizontal navigation; mobile menu below md.
2. Progress line fixed at `top:56px`, 2px height, scaleX(0) initial state.
3. Detail wrapper: `max-w-6xl mx-auto px-6 py-10`.
4. Back link; 8px-high ten-color stripe; category tags; brand title and description.
5. Real homepage screenshot in browser chrome, radius 12px; screenshot max-height 440px, top-cover.
6. Collapsed native details: AI preview; Show/Hide label.
7. Color token table: token, hex, role; bordered rounded 12px wrapper.
8. Collapsed native details: export tokens; format buttons; code max-height 340px; copy/download.
9. Document reader, section TOC, copy/download panel, format options.
10. FAQ details, related designs, footer.

## LaundryMoe assembly

Sticky header → document selector → palette stripe and identity introduction → campaign/application preview → scope-aware token table and exporter (design) / identity playground (brand) → Markdown reader with sticky section TOC and download card → cross-document CTA → footer.

Routing uses URL query `?doc=design` or `?doc=brandguideline`, plus section hashes. Real component gallery remains a separate HTML entry in an iframe to isolate application CSS. No new application router or store is needed.
