# Asana interaction reconstruction for LaundryMoe

## Source/method
Mobbin MCP searches precede implementation. High-resolution originals are downloaded via returned image_url, with canonical links in `docs/design-references/asana-interactions/sources.json`.
Mobbin provides screenshots, not Asana source code or computed CSS. The following is a reconstruction of visible structure with explicit LaundryMoe adaptation tokens.

## Extracted patterns
- Task pane: thin toolbar, compact task state, title, two-column properties, description/field sections and activity. Close/expand tools stay in the header; context remains visible beside the pane.
- Center form: restrained square-rounded surface, light divider, task title and compact field rows; actions aligned at the lower right.
- Global search: anchored below/over the top search field, no dark full-page backdrop; category chips, recent searches, grouped matches, clear input and keyboard navigation.
- Sort: small anchored menu, labeled fields with icons, selected sort marked; direction is an actual state.
- Filter: anchored panel, quick chips, condition rows, remove-condition controls, add-filter entry and reset/apply controls.

## Implementation mapping
- `WorkspacePopover.tsx`: bounded fixed-position anchored surface, transparent outside-dismiss layer, Escape/focus restoration and menu keyboard traversal. Parent dialogs/pane must defer Escape to this higher layer.
- `WorkspaceSearch.tsx`: global category search for authorized orders/modules, recent query strings scoped by internal user and branch, arrow/Enter selection, clear, empty results and result context.
- `WorkFilters.tsx`: inline expandable project search, anchored condition editor, add/remove criteria, reset and completion toggles. Preserve existing branch/permission-aware filtering.
- `WorkSortMenu.tsx` + `WorkSurface.tsx`: native select replaced with an anchored menu for default/code/customer/assignee/pickup date and ascending/descending. Missing values stay at the end; sorting applies within each status group.
- `OrderWorkspaceDetail.tsx`: compact action bar with copy/expand/close, explicit Detail/Riwayat tabs, clearer labels/properties. Existing operational commands and permission checks remain the source of truth.
- `WorkspaceDialog.tsx` / `dialog.css`: common compact Asana-like form styling, optional fixed footer and proper nested-layer focus/scroll locking.
- Production QC: service heading and labeled property rows, clearer field groups, fixed action footer; keep QC/rework/package validation authoritative.

## Tokens and behavior choices
Use Inter, #e60023 red and #fff0f2 rose, neutral #e5e6e8 borders and #73757e secondary text. Popovers radius6px with subtle shadow; central dialog radius8px. Body text13px, titles20–22px, metadata12px. Touch controls44px. Fade/scale150–180ms; pane slide200ms; reduced motion honored.
Only observed UI patterns are reconstructed. No fake comments, social actions, arbitrary drag-state transitions or unimplemented controls.

## Verification contract
Test1440/1024/768 and short-height1280×600: popover placement/scroll/resize, outside/Escape dismissal, sort direction and values, filter add/remove/reset, keyboard global search and scoped recents, branch/role isolation, side pane copy/expand/history, nested preview/search, centered QC footer and full QC/rework/packing lifecycle. Run build plus operations/RBAC/workspace domain tests.

## Completed implementation and QA
- Reconstructed5 reference screens: side pane, global search, sort, filter and centered form. Reference binaries are kept locally, never linked as expiring image URLs in application UI.
- Implemented anchored `WorkspacePopover`, `WorkspaceSearch`, `WorkSortMenu`, query normalization and branch-aware condition editing. Global search has category chips, scoped session recents, clear history/input, keyboard selection and authorized results. Project search expands inline with `/` and clears/closes with Escape.
- Sort fields: default, order code (numeric aware), customer, actual assignee and canonical pickup timestamp. Ascending/descending and reset are real; missing values always remain last.
- Condition editor supports quick filters, status/service, assignee, method, pickup-date range and authorized payment conditions. Add/remove/reset and invalid-range feedback are functional; matches update immediately and apply dismisses the panel.
- Pane has copy, expand/shrink, Detail/Riwayat, selected-task styling, exit motion and shared modal locks. History shows actual physical handoffs/audit or explicit empty states. Common dialog fields/header now use compact neutral styling and LaundryMoe red actions. QC includes property rows and a fixed action footer.
- `scripts/verify-asana-interactions.mjs` passed: keyboard search/category/clear/scoped recents, clipboard, inline service-word search, descending order, menu keyboard, all comparator contracts including missing values, add/remove/invalid dates, outside dismiss, open-popover resize, pane expansion/history, full QC failure/rework/pass/packing, nested search/labels and reduced motion.
- Bounds checked at1440×1000,1024×768,768×1024,1280×600: no horizontal overflow or off-screen popup/pane; QC footer remains fixed while the form body scrolls.
- Operations UI regression and Kravio sidebar verification scripts updated to new search/sort contract and passed. No browser page errors in all3 scripts.
- Domain verification: operations15 + RBAC26 + workspace6 =47 passing tests. TypeScript/production build passed; existing bundle-size advisory only.
- Results: `docs/research/asana-interactions-verification.json`. Screenshots: `docs/design-references/asana-interactions/`.
