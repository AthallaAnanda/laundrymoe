# Asana fidelity revision — 15 October 2026

## Research and extraction

Mobbin MCP was queried again specifically for Asana board, Home and list/detail screens. Four full-resolution reference captures downloaded to `docs/design-references/asana-fidelity/`.

- Board: https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124
- My Tasks board: https://mobbin.com/screens/6804b13f-6773-4f15-9985-61cad5650a20
- Home: https://mobbin.com/screens/d751277c-aac3-49ba-9c41-4d95d12a63df
- List/detail: https://mobbin.com/screens/95628ff8-7999-4c30-9820-5924b8fd9c59

`scripts/extract-asana-fidelity.mjs` samples the full-resolution raster palette and records image dimensions. Dominant reference colors include **#2f2e31** chrome/sidebar, **#f8f8f8** columns and **#ffffff** main/card surfaces. Raster proportions informed reconstruction; these are not claimed as original computedCSS. Asana source code is not exposed by Mobbin screenshot viewer. React component code and rendered DOM/CSS were reconstructed locally.

## Structural corrections

1. Single dark44px global chrome with working scoped search/Ctrl+K; remove separate desktop breadcrumb bar.
2.232px sidebar with Home/MyTasks/Attention and collapsible permission-derived module groups.
3. Project header with left icon/title, short subtitle and right branch/workmode controls; compact underlined tabs and toolbar.
4. Compact task hierarchy: status outline/title, customer/code, tags, avatar/date/count/custody footer. Production actions remain validated, not generic “Mark complete”.
5. Home changed from generic four-metric dashboard to contextual hero + task/module panels + work-guide cards. Rose hero is deliberate LaundryMoe branding adaptation of reference purple.
6. Lists grouped by status with collapsible section headers.
7. Desktop detail is a nonmodal620px right pane; context reflows beside it and another authorized card can be selected. Tablet/mobile use modal backdrop/focus/inert behavior.

## Measurements at1440×900

- Global chrome44px; sidebar232px.
- Operation board starts **217px** from viewport top, substantially reducing the earlier ~400px+ header stack.
- First ordinary operation card **111px** high; additional attention content grows naturally.
- Desktop panel width620px; underlying main right edge stays at/before panel left edge.
- Asana raster board source1920×1320 has sidebar/chrome/column geometry close to these normalized proportions. No numeric pixel-diff equality claim because content, brand, workflow and viewport source differ.

## Verification

- `scripts/verify-asana-fidelity.mjs`: desktop geometry, Home task/module structure, grouped section collapse, desktop nonmodal selection, Escape, global search/Ctrl+K, responsive overflow and modal restoration at768/390px.
- Full `scripts/verify-asana-rbac.mjs`: all permission-derived modules, customuser/rolebranch pairings, filtering, ownQC, separateQC/packing, payment+dispatch, faileddelivery return/reschedule, revocation and running-route recovery.
- Thermal QR/PDF80mm suite rerun; passed. Styling is independently contained in printed document.
- Final `npm run build` passed TypeScript/Vite/PWA. `npm test`: **19 suites, 163 passed, 0 failed**.
- Production preview smoke also passed: new Home, board top217px, nonmodal detail and permitted command-search navigation; no pageerror.

Artifacts: `docs/design-references/asana-fidelity-qa/` including refined Home/board/production/list/detail screenshots, `fidelity-report.json`, `fidelity-computed-dom.json` and RBAC `report.json`/`computed-components.json`. DOM/styles are actual LaundryMoe output, not Asana original source.

Remaining intentional differences: LaundryMoe branding/red/rose, Indonesian copy, official Inter, route/physical custody controls, no fake AddTask/Share/Invite widgets. Backend/security/physical printer scope unchanged.

## Revision inventory

-6 redesigned surfaces: chrome/sidebar, Home, project-header/toolbar, board cards, grouped lists, right detail context.
-4 exported React components in3new files: WorkspaceDashboard,WorkspacePageHeader,StaffAvatar,OrderCardFooter. Their reconstructed code lives under `src/workspace/`.
-4 new specification files (revision wrapper + Dashboard + PageHeader + TaskMetadata).
-4 newly downloaded full-resolution Asana reference images; existing official LaundryMoe logo/font reused. Reference image palettes and local rendered DOM/styles persisted separately.
