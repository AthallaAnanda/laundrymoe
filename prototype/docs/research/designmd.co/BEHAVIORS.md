# Behaviors and provenance

## Reference evidence (SSR; live browser returns 403)

- Native `details` defaults closed for preview and export. Summary labels show Show or Hide based on open state.
- Export formats: shadcn, Tailwind, CSS, JSON, WordPress, Elementor; first selected SSR state is shadcn. Button styles invert foreground/background when selected.
- Code preview: scroll overflow, max-height 340px, monospace, 12px.
- Header resource menu declares aria-expanded=false; mobile hamburger declares aria-controls and 200ms bar transitions.
- Reference text links declare color transitions 150ms. Navigation CTA declares hover opacity .95 and translateY(-2px).
- Scroll progress initial scaleX(0) is present in SSR; runtime trigger implementation is unverified.
- Reference theme boot script supports stored preference and light/dark startup; no actual dark product tokens should be invented for LaundryMoe.
- Runtime scrollspy mechanism, precise breakpoints, theme toggles and other states cannot be asserted from live measurements.

## Implemented adaptation contract

- Two documents: query-param routing, popstate support, section hash deep links and direct reload.
- Scroll model: native page scroll, sticky desktop TOC with active section updated from heading positions; link clicks scroll to content. Reduced-motion uses immediate scrolling.
- Document reader: click-driven read/raw mode. Raw mode displays exactly the downloadable canonical Markdown.
- Copy: Clipboard API with selection fallback, success/failure toast only after completion.
- Download: real Blob links, exact UTF-8 Markdown; CSS, JSON and Tailwind exports use their actual contents and MIME.
- Token scope buttons select customer, brand or home without mixing CSS overrides. Copy/export use selected scope.
- Preview and exporter panels use details. Gallery iframe auto-resizes on authenticated same-origin postMessage from its contentWindow.
- Header mobile navigation uses a controlled, labeled drawer. Theme preference is scoped to documentation and persisted locally.
- UI gallery imports original Button, StatusPill, Sheet, TopBar, BottomNav, HomeServiceRail, ServiceArt, BookingProgress and QuantityStepper with local state.
- Responsive QA targets 1440, 768 and 390px, plus a 320px overflow check. Adaptation decisions: desktop TOC above 900px, mobile menu below 760px; no claim these are extracted reference breakpoints.
