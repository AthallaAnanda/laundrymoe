# Internal readability refresh — 16 October 2026

## Research via Mobbin MCP

Fresh searches were run for Asana project boards, list/detail activity, Home, and account settings. Images below are downloaded from the MCP results' full-resolution `image_url`, not enlarged previews.

| Reference | Local evidence | Observed anatomy | LaundryMoe mapping |
| --- | --- | --- | --- |
| [Board](https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124) | `asana-board.webp` | Dark navigation, light lanes, white cards, dominant task names, priority tags, avatar/date footer | Journey and production cards, separate payment/custody metadata, visible next actions |
| [List and activity](https://mobbin.com/screens/b5a95e9a-47da-40c6-97eb-1649d3ae7fd4) | `asana-list-activity.webp` | Group headings, selected row tint, right-side detail, distinct description/activity regions | Grouped operational tables and order detail/history |
| [Home](https://mobbin.com/screens/5bef03d3-11e0-4925-bae1-52529effba86) | `asana-home.webp` | Greeting, white task/project panels, readable rows and grouped module links | Team dashboard, rose brand canvas, operational shortcuts |
| [Settings](https://mobbin.com/screens/a4e1bf2c-c29e-4366-a5fd-4b1926b93088) | `asana-settings.webp` | Strong section labels, secondary descriptions, aligned actions and quiet dividers | Branch/master/policy views and internal forms |

MCP also returned a dark board and an empty board. They informed the distinction between active content and empty sections; the selected implementation uses the light work surface requested in the plan.

Mobbin exposes raster screen evidence, not Asana's JSX, font files, computed CSS, or interactive source. The code is reconstructed in LaundryMoe's existing React components. Reference screenshots cannot establish original CSS pixel sizes or responsive behavior.

## Revised implementation plan

1. Retain locally hosted Inter variable. Comfortable density: primary content 14–15px; metadata 12–13px; section titles 16–18px; page titles 24–28px.
2. Centralize the internal semantic palette: primary `#1e1f21`, secondary `#4b5563`, metadata `#626873`; white surface and `#f6f7f8` lanes. Keep LaundryMoe red `#e60023`, dark red `#bf001d`, pale rose, charcoal navigation, and the existing yellow/orange/teal/mint/grape supporting palette.
3. Apply a shared visual theme to the shell, existing component families, and portalled dialogs/popovers/tooltips. Keep geometry rules in their component stylesheets; shared typography and semantic treatments live in one internal theme.
4. Strengthen identity, totals, section labels, selection, and next actions. Status must retain text/icon context; work stage, payment, and physical custody remain separate facts.
5. Verify the rendered application at desktop/tablet/mobile widths, text contrast, keyboard interactions, dialog scrolling, production build, and domain tests. Capture actual LaundryMoe DOM/computed styles independently of reference evidence.

## Extraction map

- Shell and header: `Workspace.tsx`, `WorkspaceSidebar.tsx`, `SidebarNavigation.tsx`, `WorkspacePageHeader.tsx`.
- Card anatomy: `OperationsBoard.tsx`, `Production.tsx`, `TaskMetadata.tsx`.
- Grouped table: `WorkSurface.tsx` (`GroupedWorkList`) and each module's row renderers.
- Shared semantics: `kit.tsx` (`Badge`, `Action`, `Field`, `SearchBox`, `Empty`, `Section`).
- Detail and overlays: `OrderWorkspaceDetail.tsx`, `WorkspaceDialog.tsx`, `WorkspacePopover.tsx`.
- Shared visual implementation: `src/workspace/internal-theme.css`.

### Reconstructed feature anatomy

```tsx
<WorkBoardLane title={stage.label} count={orders.length} color={stage.color}>
  <button className="ws-task" data-selected={selected}>
    <span className="ws-card-reference">{/* stable order code + attention */}</span>
    <span className="ws-task-heading">{/* primary service title */}</span>
    <span className="ws-card-customer-line">{/* customer identity */}</span>
    <span className="ws-card-tags">{/* payment and progress, independently */}</span>
    <OrderCardFooter order={order} owner={owner} />
    {/* explicit operational reason / next step */}
  </button>
</WorkBoardLane>
```

This is the existing LaundryMoe card structure mapped to the inspected reference anatomy, not extracted Asana source.

## Verification

`before-*` captures record the current app before these changes, not historical screenshots. `after-*` captures and `after-computed.json` record the final rendered implementation. `extracted-components.json` contains actual local component markup for the mapped card/table/property/dialog patterns.

### Measured changes

| Element | Before | After |
| --- | --- | --- |
| Board service title | 14px / 500 | 15px / 600, primary ink |
| Board order code | 11px, `#888b96` | 12px / 550, `#4b5563` |
| Finance amount | 13px, `#8392a9` | 14px / 600, `#1e1f21` |
| Branch secondary identity | 10px, `#929ba9` | 12px, `#626873` |
| Detail property label | 12px, `#949ba8` | 13px / 500, `#4b5563` |
| Home panel heading | 14px / 500 | 17px / 650 |
| Dialog heading | 14px / 500 | 18px / 650 |

White-background contrast: primary **16.49:1**, secondary **7.56:1**, metadata **5.60:1**. Badge tone backgrounds have separately paired dark text. Production next actions now use solid LaundryMoe red; secondary actions remain outlined. Home identity is split into order code and customer so mobile rows retain both information layers.

### Checks completed

- Final `npm run build`: passed TypeScript, Vite and PWA asset generation.
- `scripts/verify-internal-readability.mjs`: **101 after captures**, no runtime errors, no document/workspace horizontal overflow. Wide tables, view tabs, calendars and boards scroll within their own regions.
- Home and the 18 operational/access/settings/report/audit modules checked at **1440×1000, 1024×1000, 768×1000 and 390×844**. Four system modules additionally checked at 1440/390px.
- Order detail and user forms checked at all four widths; populated payment/report/claim dialogs checked at 1440/390px.
- All sampled text sizes >=12px; visible enabled direct-text nodes in captured work/overlay states have contrast >=4.5:1. The audit composites solid ancestor background colors, normalizes CSS colors with canvas, and excludes disabled/inert content and SVGs. It is a check of these captured states, not a blanket accessibility-conformance claim.
- Touch action height >=44px verified for production, modal and detail actions at tablet/mobile widths.
- Verified no report/header action overlap with branch controls; this caught and corrected a pre-existing export-button collision.
- Keyboard filter/global search/Escape passed. Short **720×450** reflow viewport (proxy for a 1440×900 window at 200% zoom) verified persistent footer and independently scrollable form body. This is layout simulation rather than changing the browser's zoom setting.
- Scope check passed: internal semantic tokens are absent when switching to courier field mode and the customer app.
- Production preview smoke at port 4173 passed: 28px Home heading, 14px financial table, charcoal amounts, no runtime errors. Evidence: `production-finance-1440.png`.

`npm test` exits with one existing time-sensitive failure in `scripts/tracking-sections.test.mjs`: its demo fixture is fixed at `2026-10-14T12:00:00+07:00`, while delivery eligibility reads the current clock. Re-running that file with `Date.now` pinned to its fixture time passes **7/7**. The final `workspace.test.mjs` suite (not reached by the fail-fast runner) was run separately and passes **6/6**. Tracking source and tests were not changed in this visual refresh.

### Reproduce visual QA

With the Vite dev server running and Playwright available:

```bash
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/verify-internal-readability.mjs
```

`APP_URL` and `QA_OUTPUT` can override the application URL and artifact directory. The script uses a fresh browser context and creates case examples only inside that isolated browser state. `--baseline` is for capturing a genuine pre-change checkout; running it after implementation would replace the saved before evidence.
