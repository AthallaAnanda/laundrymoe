# Role & permission — grouped access editor redesign

> Superseded by the user-requested StackAI permission × role matrix. See `STACKAI_ROLE_MATRIX.md` for the current design, tooltip behavior, source-extraction boundary and verification. This document records the previous tabbed-editor baseline.

## Reference-first method
Planning reviewed these Mobbin screens before implementation:
- [StackAI grouped permission matrix](https://mobbin.com/screens/4ea9f2dc-ed99-4447-8e40-c929a2b40a2f): clear permission states and feature grouping.
- [Workable role permission editor](https://mobbin.com/screens/fa11feb3-58b7-45c4-9cd3-9e71765fc3bc): permission rows with independent save controls.

High-resolution originals, before captures and verification screenshots are in `docs/design-references/asana-roles/`. These are raster references, not source HTML/computed CSS. LaundryMoe adapts their grouping/state hierarchy to the established Asana-inspired project list, centered dialog and brand tokens.

## Before
`RolesView.tsx` used a card-wrapped list with always-expanded status/type controls. It lacked sorting and visible scoped usage. `RoleEditor.tsx` rendered every permission group expanded and placed identity, permission selection, capability preview and status actions in one long form. The preview described catalog modules as available menus, and copied/new-role diffs used the copied definition as their baseline rather than an empty new role.

## Delivered
### Role list
- Shared project header; real **Semua / Aktif / Nonaktif** views with authorized counts.
- Semantic table with role/description, template/custom kind, dependency-closed permission and module counts, visible usage, status and actions.
- Search by name, description or ID, `/` focus shortcut, clear/Escape, kind filter popover and reset/empty behavior.
- Sort by name, permission count or visible active-user count in either direction. Usage sorting is unavailable without readable grants.
- Actual active grants and distinct active users are counted only through `useAccessView` readable branches. Missing assignment/user access is labeled unavailable rather than presented as zero. Inactive roles explicitly note that grants do not give effective access.
- Create, copy from template, duplicate and manage/view actions preserve their existing global permission checks.

### Structured role editor
- Shared centered dialog with **Informasi / Permission / Perubahan** sections. A new role opens on identity; an existing role opens on permissions. State persists while switching sections.
- Information section: name, description, optional starting template, copy-source context, role type and global-definition context. Status action is separate from unsaved definition edits.
- Permission picker: group navigation with selected/total counters, module fieldsets, search by module/action/ID, all/selected filter, and displayed-result bulk selection with checked/indeterminate state.
- Search switches to all groups so cross-module matches can be found. Bulk selection affects only displayed grantable permissions; closure keeps dependencies required outside the displayed group.
- Permission rows expose stable technical IDs, explicit-global tags and readable prerequisite/dependent labels. Required permissions cannot be unchecked while selected actions depend on them. Orphaned prerequisites remain ordinary selected permissions until explicitly removed, consistent with the existing closure-based selection behavior.
- Change preview: correct added/removed permission lists, metadata changes, visible impacted-user/grant counts and capability-by-module summary. New copies compare against an empty new role. The preview does not equate every catalog module with an actual sidebar menu.
- Fixed footer: permission/diff counters, Cancel/Close and Save/Create, disabled for empty name, unchanged existing draft, stale definition, unavailable authority or unheld permissions.
- Existing role activation/deactivation confirmation is now a focused nested dialog. It operates on the stored definition, retains grants/history and reports command errors in the active confirmation dialog.
- Stale definition detection blocks save/status actions and offers an explicit reload that resets the editor to the latest stored role.
- Read-only users may inspect identity, selected permissions and capability preview. They receive no save/archive mutation controls; global-limited editors cannot grant capabilities beyond their effective global permissions.

## Visual and operational contract
- White workspace, Inter, underlined red/rose active states, fine neutral table rules and compact metadata, matching previous pages.
- Table owns horizontal/vertical scrolling with pinned header/identity column; no alternate mobile card tree. Tablet/coarse-pointer controls use 44px targets.
- Permission editor expands to 1040px on desktop; group navigation moves to a horizontal scroller on narrower widths. Permission rows become single-column. Dialog footer remains visible at short heights.
- Uses existing `WorkspaceDialog`/`WorkspacePopover` focus, Escape, layering, exit-motion and reduced-motion behavior.
- No permission IDs, role templates, grants, command schema or backend policy changes. `saveAccessRole`, dependency closure, scope matching, actual audit identity, offline rejection and last-global-admin protection remain authoritative.
- Role edits remain organization-wide; visible branch usage is contextual information, not a new boundary on the definition itself.
- Styling is role-specific. Users, assignments and effective-permission pages retain their existing views/shared components.

## Verification
`scripts/verify-asana-roles.mjs` passed with isolated QA identities and actual access commands:
- All/active/inactive counts; kind filter; search/empty/reset and keyboard focus; name sorting in both directions.
- One-branch versus all-readable-branches usage (one versus two active assigned users). No-usage-access reader receives no fabricated zero counts.
- Create role with dispatch action and exact cross-module dependency closure; required-read lock and explanation; selected-only filtering and search/reset.
- Bulk finance-group select/unselect preserves choices in other groups; indeterminate state and explicitly removable orphaned prerequisite verified.
- Template starting state, duplication with exact copied permissions, new-role diff baseline, rename, permission removal and saved preview.
- Activation/deactivation and retained grants. Disabling an assigned role immediately removes the assigned user's capability; reenabling restores it while orders remain unchanged.
- Role updated by another store command becomes stale, disables save and reloads the latest description.
- Deactivating the final global administrator role rejects through the existing command, leaves role active and displays the error in the status dialog.
- Role-only read access, disabled mutation controls, unavailable usage; limited global role editor rejects unheld template permissions and can create only a permitted order-read role.
- Reload retains created/renamed roles. Existing user, assignment and effective-permission surfaces remain reachable.
- List and editor at 1440×1000, 1024×768, 768×1024, 390×844 and 1280×600. Pinned identity header, fixed footer and dialog bounds verified. No page-level horizontal overflow or browser errors. Table-level overflow is intentional on narrow widths.
- Latest desktop/mobile/list/change-preview/read-only/template screenshots visually reviewed.

Domain regression: **RBAC 26 + workspace 6 = 32 passed**. TypeScript and production build passed. Raw UI results: `docs/research/asana-roles-verification.json`.

## Main implementation files
- `src/workspace/access/RolesView.tsx`: role registry, controls and editor sessions.
- `src/workspace/access/RoleEditor.tsx`: structured role definition, preview and status dialog.
- `src/workspace/access/RolePermissionPicker.tsx`: grouped selection and dependency presentation.
- `src/workspace/access/roleView.ts`: closed counts, scoped usage and diff projections.
- `src/workspace/access/roles.css`: scoped role workspace/editor styling.
- `src/workspace/AccessManagement.tsx`: role-specific shared-workspace surface integration.
