# Asana visual fidelity revision

Targets: Workspace.tsx/App.tsx chrome, WorkspaceDashboard.tsx, WorkspacePageHeader.tsx, OperationsBoard.tsx/Production.tsx cards, WorkFilters.tsx toolbar, OrderWorkspaceDetail.tsx, workspace/asana-fidelity.css.

References: Mobbin Asana board 0a9f2bf5-409a-4af8-9493-531dd6868124, home d751277c-aac3-49ba-9c41-4d95d12a63df, list/detail 95628ff8-7999-4c30-9820-5924b8fd9c59. Fullresolution + raster samples saved by extract-asana-fidelity.mjs. Source is image, not original Asana DOM/CSS. Implementation code and computed styles will be extracted locally after QA.

## Discrepancies to fix
- Current duplicated breadcrumb bar, tall title block and two filter rows consume ~420px before cards; reference board starts much closer to top (~20–24% image height).
- Current order cards show metadata as six separate text lines. Reference prioritizes title, small colored tags, then compact assignee/date footer.
- Current Home four generic metric cards is unlike Asana's contextual hero + My Tasks/Projects split + learning cards.
- Current large all-expanded navigation and uppercased groups diverge from short primary navigation and subordinate project lists.
- Current full dimmed overlay diverges from visible list alongside a right detail pane.

## Build contract
- Dark global chrome44px, actual global command search; official logo/account preview remain, customer/driver chrome independently scoped.
- Internal sidebar232px with Home/My Tasks/Attention primary navigation, collapsible permission-derived module groups. All modules remain reachable. Branch controls integrated into project-header row, no separate desktop breadcrumb row.
- Shared project header: icon left/title20px/count metadata inline, underlined Daftar/Papan tabs, bounded toolbar36pxcontrols desktop; touch targets44px at tablet/mobile.
- Cards: small completion/status circle before title, meaningful order code/service title, terse customer/subtitle, colored tags, compact footer avatar/date/physical count. Show attention visibly but avoid repeated paragraphs. All payment/read/custody rules preserved.
- Home: LaundryMoe muted-rose hero (reference purple deliberately rebranded), compact stats; task card and 2-column work module grid; actual scoped counts and usable navigation. No fake tasks, share/invite/customize controls.
- Detail: transparent outside surface, desktop main reflows beside620px right panel. Desktop is nonmodal: clicking another authorized card updates the pane. Tablet/mobile retain overlay, focus trap and inert background. Escape closes the topmost pane/sheet. No generic Mark Complete to bypass laundry rules.
- Desktop1440 compact;<=900 drawer navigation/44pxtouch;<=640 stack/filterdialog/mobilefullwidth. Driver remains max520 customer-style surface.
- CSS chosen to fit screenshot proportions, raster palette used where relevant. Fonts official Inter local. Reduced-motion no movement.

## QA
Compare screenshots at1440 with full-resolution reference; verify board top position and metadata density, Home task/module arrangement, no clipping/drawer offscreen. Run current RBAC workflow QA, build and appropriate regressions. Canonical screenshot links in report. Do not claim pixel-perfect original source extraction.
