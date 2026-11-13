# Kravio sidebar interaction extraction

Source: https://kravio-dashboard.vercel.app/ (2026-10-15).
Scope: adapt sidebar interactions/animation to the existing LaundryMoe application, not replace dashboard content or branding.
Browser: Playwright Chromium. Browser MCP launch failed because its configured Chrome binary is absent; the installed Playwright Chromium was used directly for identical browser automation.
Evidence: named JSON files contain computed styles, DOM, ancestors, states, and screenshot counterparts in `docs/design-references/kravio-dashboard.vercel.app/`.

## Interaction model
Click-driven sidebar and independent click-driven expandable navigation groups. Scroll sweep confirmed sidebar does not auto-switch or collapse on page scroll. Native scrolling; no Lenis/Locomotive container observed.

## Desktop
- Breakpoint `min-width: 1024px`, confirmed at 1023/1024 and source matchMedia.
- Expanded wrapper width 250px, collapsed width 0px, overflow hidden.
- Transition `width 300ms cubic-bezier(.16, 1, .3, 1)`.
- Fixed-width sidebar interior avoids text reflow during collapse.
- Interior opacity 1 → 0, `opacity 200ms cubic-bezier(.4, 0, .2, 1)`.
- Collapsed wrapper becomes inert; header exposes Open sidebar button. Click restores expanded layout.
- Content flexes into released width. No icon-only rail and no hover-triggered expansion.

## Tablet/mobile
- Widths 768px and 390px default to hidden sidebar; Open sidebar opens overlay.
- Panel 250px wide, translateX(-100%) → 0, `transform 300ms cubic-bezier(.16, 1, .3, 1)`.
- Backdrop black 20%, `backdrop-filter: blur(2px)`, opacity 0 → 1 over 300ms cubic-bezier(.4, 0, .2, 1).
- Escape, backdrop click, and panel collapse control dismiss overlay.
- Overlay remains in DOM for exit motion. Hidden state disables pointer events and makes panel inert.
- Switching to desktop closes overlay state, preserving separate desktop collapse preference.

## Navigation
- Multiple expandable groups can be open together (Tickets remained open when Agents & Teams opened).
- Grid wrapper animates `grid-template-rows`, `opacity`, `margin`, each 300ms cubic-bezier(.16, 1, .3, 1).
- Closed: grid 0fr, opacity 0, margin 0. Expanded: grid 1fr, opacity 1, margin-top 2px.
- Inner overflow hidden; submenu remains mounted; closed submenu buttons tabindex -1.
- Chevron rotates 180 degrees over 300ms with the same expo easing.
- Main item background, shadow, border, color transition 150ms cubic-bezier(.4,0,.2,1).
- Main item icon scale 1 → 1.1 over 200ms cubic-bezier(0,0,.2,1).
- Subitem label hover padding-left 0 → 6px, text muted rgb(107,114,128) → rgb(31,41,55), transparent → rgba(255,255,255,.7), over 200ms cubic-bezier(.4,0,.2,1).
- Subitems have curved tree branches and dot markers; active submenu label retains indentation and medium weight.
- Reference main rows 32px, submenu rows 28px, 2px vertical gap, icon 16px, text 13px/12px. LaundryMoe keeps 44px tablet/coarse-pointer targets.
- Reference brand icon rotates -8deg and scales 1.05 on hover over 300ms expo.

## Adaptation
Reuse LaundryMoe dark sidebar colors, Inter, logo and Lucide icons. Keep Indonesian labels, branch-scoped menu filtering, page routing and current-user details. Use 250px expanded width to match reference movement; offset panel below existing prototype chrome. Reduced motion disables motion. Add focus restoration/trapping for overlay to match the application's dialog conventions.
No reference binary assets are needed for this behavior-only adaptation. Source JS/CSS are downloaded as research evidence, never loaded by the application.
