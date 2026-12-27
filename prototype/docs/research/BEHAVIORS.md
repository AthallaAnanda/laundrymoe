# Internal workspace reference — observed 14 October 2026

Reference: https://gr8r-taskmanagement.vercel.app/. Playwright direct Chromium is used because MCP expects an unavailable Chrome binary. Source bundles and per-state computed CSS/DOM are isolated under `gr8r-taskmanagement.vercel.app/`; screenshots are under the matching design-references folder.

- Interaction model: click-driven navigation/tabs/drawer, hover feedback; native independent sidebar/content/board scrolling. No Lenis/Locomotive elements were found. Scrolling Home leaves the 46px topbar in place and does not change its styling.
- Desktop 1440: 252px sidebar, 46px topbar, flexible content; board horizontal scroll with independent columns. Column width 284px, gap 12px. White cards, 8px radius, 10px 12px padding.
- Hover card: translateY(-1px), shadow `0 2px 6px -2px rgba(0,0,0,.08),0 0 0 1px #dad7d0`; transition shadow 140ms and transform 180ms cubic-bezier(.23,1,.32,1).
- Board/List/Table click switches presentation of the same tasks. Card click opens a 620px fixed right drawer; Escape closes it. Properties, description, subtasks, attachments and activity occupy the detail view.
- Tablet 768: sidebar off-canvas, 16px gutter, board horizontally scrolls without document overflow. Mobile 390: 50px topbar, fixed bottom navigation, full-width detail; board remains horizontal. Source breakpoints: 1100,900,640px.
- Reference supports unrestricted native mouse drag/drop. LaundryMoe must validate role, workflow and physical handoff and offer explicit buttons for touch users. No reference data edits are required for extraction.
- LaundryMoe adaptation: Inter from current official brand assets; red #e60023 instead of indigo, official LaundryMoe SVG logo. Preserve warm neutral canvas and thin borders but use minimum 44px primary touch targets and clear Indonesian actions.
