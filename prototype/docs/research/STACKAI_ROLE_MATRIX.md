# Role & permission — StackAI matrix reconstruction

## Requested reference and extraction boundary
Requested flow: [StackAI — Adding a role](https://mobbin.com/flows/fa26aaaf-aa62-48a7-8b13-b39bbb12e3d4).

Mobbin MCP returned the exact requested flow with five screens. Observed and reviewed:
1. [Initial permission matrix](https://mobbin.com/screens/cdb99363-8bc0-4c12-8127-96b001fae463): permissions as rows; existing roles as columns; gray expandable module rows.
2. [Create-role dialog](https://mobbin.com/screens/86f11522-3b8f-4ee4-9835-211b4990ee51): short name/optional description form, separate footer actions.
3. [Populated create-role dialog](https://mobbin.com/screens/7a1372d3-96b2-4185-9451-4cf780c04dd0): role identity remains independent from permission selection.
4. [New role column](https://mobbin.com/screens/4ea9f2dc-ed99-4447-8e40-c929a2b40a2f): the created role appears beside existing roles.
5. [New role permission selections](https://mobbin.com/screens/4a80b0e2-e462-407e-8842-d0fd15510391): direct checkbox comparison on the matrix.

All five high-resolution originals are saved in `docs/design-references/stackai-role-matrix/`. Fetching the requested Mobbin URL returns the Mobbin viewer, not StackAI application source. Original StackAI DOM/CSS was not provided or claimed. The extracted visible hierarchy was reconstructed as React components and scoped CSS. `docs/research/role-matrix-local-extraction.json` captures the resulting **local LaundryMoe** table DOM and computed component styles, explicitly labeled with that boundary.

## What replaces the previous design
The primary role registry and three-section permission modal are replaced by one direct **permission × role matrix**. The old `RoleEditor.tsx`, `RolePermissionPicker.tsx` and role-only CSS were removed after checking references. Existing users, grants and effective-permission views retain their shared components.

## UI contract
- Desktop reference structure: large first permission column; compact role columns; Create role button after the role headings; lightly shaded module headings; fine row rules; clear square checkboxes.
- LaundryMoe adaptation: existing shell/logo/Inter, red `#e60023` selected/action states, rose draft highlights and dark readable labels. The previous pale blue body copy is replaced by neutral high-contrast text.
- Header and first permission column remain pinned during both horizontal and vertical scrolling. Narrow screens keep the comparison matrix with bounded horizontal scrolling rather than switching to unrelated cards.
- Search by module, action, readable label or permission ID. Group filter, expand/collapse individual/all modules and a role-column chooser with active/all/inactive status and role-name search.
- Default displays actual active roles in their stored order. New roles reveal their column automatically; role counts follow actual selections. Hidden role drafts remain part of the review/save batch.
- Role headings open a compact identity/status dialog. Create requires name and optional description; permissions are selected on the matrix after creation. Duplicate copies the chosen permissions into a new custom role. Rename and active status use the existing role commands.
- Changes remain local drafts. Changed cells/headers are highlighted; a fixed workspace footer shows role count and additions/removals with Cancel, optional review and Save changes. Review is not a mandatory approval step.

## Dotted-underlined tooltip behavior
- Module and permission labels use actual CSS dotted underlines, not literal ellipsis text.
- Hover, keyboard focus or click/tap exposes one portal tooltip containing explanation. Permission tooltips include prerequisites, explicit-global scope when relevant and the technical permission ID as secondary information.
- Required/blocked checkboxes have a focusable/tappable wrapper with an explanation of dependency, read-only access, inactive role, stale draft or delegated authority. Disabled controls do not swallow pointer events. Enabled checkbox focus is associated with its tooltip through `aria-describedby`.
- Click/tap pins the explanation; Escape, outside interaction or matrix scroll dismisses it. Pointer may move onto the tooltip to read its contents. Placement is clamped to viewport bounds, with scrolling for long explanations; reduced motion is respected.
- Normal pickup branch receipt is described accurately: the retained administrative receipt permission is not presented as the normal driver-confirmed flow.

## Domain preservation and atomic save
- Existing catalog IDs, branch/global permission semantics, template definitions and additive grants remain unchanged.
- Checking an action includes its required permissions through existing dependency closure. A required permission cannot be unchecked while selected actions depend on it; the tooltip names those actions. After removing dependent actions, remaining prerequisites can be explicitly unchecked.
- Every mutation requires current global role-management authority and possession of all permission capabilities being saved. Inactive/read-only/stale/ungrantable cells explain their state.
- `saveRolePermissionChanges(changes)` in `src/prototype.ts` validates all role snapshots and permission closures **before one access commit**. Duplicate/unknown/stale/unheld changes fail without partially saving other role drafts.
- Existing last-active-global-access-admin check runs against the complete final access state. Offline write guard, actor identity and audit remain authoritative. Unchanged batches are no-ops.
- Stale role draft can be reloaded individually, preserving other role drafts. Hiding a role or filtering permissions does not silently remove its changes.
- Role metadata edits use stored identity snapshots; concurrent metadata changes make an existing permission draft stale, requiring explicit reload rather than overwriting newer data.
- Existing assignments, users, order/payment/custody and work history are not modified by matrix permission saves.

## Verification
`scripts/verify-role-matrix.mjs` passed:
- Matrix visible with actual roles, group filter/search/empty/reset, individual and all-module collapse; role column hide/show and retained hidden draft.
- Create two custom roles, direct changes on different role columns, dependency locks and readable explanations, optional combined review and one atomic save with exact dependency closure.
- Cancel reverts draft; stale definition blocks save, per-role reload retains another role's draft and saves only the remaining changes.
- Rename, duplicate exact permissions, deactivate/reactivate, reload persistence and final-global-admin protection.
- Read-only identity cannot create or edit; limited global manager cannot check unavailable capabilities and can save a role containing only delegated capabilities.
- Dotted underline style, hover explanation, prerequisites/ID content, keyboard focus and `aria-describedby`, Escape, pinned click, actual touch-context tap, scroll dismissal and narrow viewport tooltip bounds.
- Matrix at 1440×1000, 1024×768, 768×1024, 390×844 and 1280×600. Top-left identity corner remains pinned in both scroll directions; no document-level horizontal overflow. Compact dialog at 1440/768/390/1280×600; footer remains fixed.
- Fresh default 5-role matrix, desktop tooltip/dependency/review/dialog and touch tooltip screenshots visually reviewed. No browser page errors in the completed verification.
- Local DOM/CSS extraction saved with final fresh-context screenshot.

Domain regression: **role-matrix 7 + RBAC 26 + workspace 6 = 39 passed**. Matrix-specific tests cover multi-role atomicity, stale second role, last-admin final state, invalid/duplicate inputs, delegated/revoked authority, offline/no-op behavior and actual assigned-user effective access after reload. TypeScript and production build passed.

Raw browser results: `docs/research/role-matrix-verification.json`. Existing `scripts/verify-asana-roles.mjs` delegates to the current matrix verification entry point.

## Implementation mapping
- `RoleMatrixWorkspace.tsx`: matrix, module/role controls, permission drafts and combined review.
- `MatrixTooltip.tsx`: hover/focus/tap tooltip with viewport-aware portal placement and input descriptions.
- `RoleMetadataDialog.tsx`: short create/rename/duplicate/status form.
- `roleMatrix.ts`: readable permission labels, context help, dependency and draft projections.
- `role-matrix.css`: reference-derived geometry, pinned table axes, neutral contrast and LaundryMoe red adaptation.
- `RolesView.tsx`: stable module export; `roleView.ts`: dependency-closed counts and scoped usage helper.
- `src/prototype.ts`: atomic permission-batch command reusing existing authorization/commit boundary.
