# Pengguna — reference-first workspace redesign

## Reference research
Mobbin MCP search preceded implementation. Screens reviewed during planning:
- [Tailscale users](https://mobbin.com/screens/1ba0db76-fcab-4024-9adf-0f4f1809b02d): identity/contact table, status and role filters.
- [Tailscale user actions](https://mobbin.com/screens/0d01803d-431e-49b1-954a-bf3b15fc1e6b): contextual management menu per user.
- [7shifts assignments](https://mobbin.com/screens/90833d31-183a-4359-8bcf-b0cc23221b68): explicit relationship between employee, location and role.
- [Asana users](https://mobbin.com/screens/5c8ac940-052c-4e8b-8598-52686804cbbd): flat user views, status columns and compact table controls.

High-resolution originals and before/final screenshots are saved in `docs/design-references/users-workspace/`. These are raster references, not original application HTML/computed CSS. LaundryMoe reconstructs the hierarchy with existing React components and brand tokens. `docs/research/users-local-extraction.json` records DOM/styles from the **local reconstruction**, not the source applications.

## Before
`UsersView.tsx` combined a card-contained identity list, always-expanded search/status/role/branch controls, a separate no-access checkbox, a long detail dialog, and identity forms with sticky footers inside scrolling content. Every action required opening detail. Identity editing buttons checked a single visible branch even when the target had active assignments on additional scopes.

## Delivered
### Registry
- Shared project header and real **Semua / Aktif / Nonaktif** views with readable identity counts.
- Semantic table: user/contact, account status, actual role–branch pairs, effective-access summary and contextual actions.
- Name/email/phone search, `/` focus shortcut, Escape/clear/reset. Filters for actual role assignments, branch and absence of effective access are in an anchored popover. Sort by name or account status in both directions.
- Role and branch are kept paired rather than independently combined. Up to two assignments are shown inline, with the rest available through detail.
- Account active state is distinct from effective access. An active account can have no access because it lacks a grant or its role is inactive. Unreadable access data is labeled unavailable, not fabricated as zero permissions.
- Dotted-underlined help explains account state, assignment and effective access through the existing hover/focus/tap tooltip behavior.
- Row menu: view, edit identity, give role, activate/deactivate, according to current effective authority. Identity/row click and a direct Detail action remain available.
- Sticky table header and identity column; table owns horizontal/vertical scrolling. No duplicate phone-card registry.

### Detail and identity forms
- Centered detail starts with identity, contacts and eligible actions. Actual role–branch grant rows show active/revoked state and inactive-role/account context.
- Effective permissions and work context are collapsed until requested. Per-branch permission source inspection reuses the existing effective-permission component. Work comes from actual scoped work-impact projections.
- Identity create/edit form contains only name, optional email and phone. Native email validation and required trimmed name remain; buttons sit in the shared fixed dialog footer.
- New-user flow shows an explicit next step to give a role. New identity alone creates no grant; the next-step banner clears once an active visible role is assigned.
- Identity editor detects an updated stored identity, disables saving and offers reload. Activation/deactivation uses a separate short form with actual visible work context and command errors.
- Read-only/hidden-scope detail remains readable without exposing inaccessible grant pairs or presenting mutation buttons that cannot cover the complete target scope.

### Grant flow from a user

> The later assignment redesign replaces the editor internals while retaining the user-page fixed-user flow. See `ACCESS_ASSIGNMENTS_REDESIGN.md` for the current editor and its direct before/after access preview.
- Existing `AssignmentEditor` supports an optional compact mode for the user page. User identity is fixed to the selected user; select a role and its branch scope.
- Permission preview is optional/collapsed, with the existing dependency and grant-authority validation retained. Footer Cancel/Grant remains outside the scrolling body.
- Existing assignment page keeps its noncompact behavior. No permission or grant schema changes were introduced.

## Authorization and data semantics
- Readable identities continue to use `visibleAccessUsers` and `useAccessView`.
- Identity action availability mirrors `saveAccessUser`: every active assignment scope must permit the identity update/archive verb, including target scopes not readable in the current detail. If the target has no active grants, fallback authority follows current context or explicit global permission.
- This check does not require possession of the target's job permissions; it preserves the command's separate identity-management rules.
- Creation in all-branch context requires the corresponding global authority; a branch-only creator uses a concrete active branch. No UI branch hint is treated as a fabricated authority scope.
- Inaccessible grants are not displayed or removed. Without users+roles+access read on the same branch, role filters and effective-access filtering are disabled.
- Granting retains real role/branch authority checks, active user/role guards and concurrency tokens. Activation changes only identity active state; grants and order/custody/work history remain stored.
- Last active global access administrator protection remains enforced by the existing domain command.
- No joined/last-seen timestamp, invitation status, online indicator, photo identity or employee assignment was invented.

## Shared component follow-up
- Tooltip CSS was extracted into `matrix-tooltip.css` so both role matrix and user guide reuse the same behavior without importing unrelated matrix layout styles.
- Role-matrix regression exposed the role-column picker closing when hiding a column changed matrix scroll geometry. `WorkspacePopover` now has an opt-in `dismissOnScroll={false}` mode for this picker only; it repositions instead. Other popovers keep their default outside-scroll dismissal. Matrix regression passed after the fix.

## Verification results
`scripts/verify-users-workspace.mjs` passed using isolated users/roles/grants created through existing commands:
- View counts, phone search, empty/reset, role/branch/no-effective-access filters, name ascending/descending and account-status sort.
- Account inactive, role inactive, unassigned identity and effective access are represented distinctly.
- Dotted tooltip content, actual role–branch pairs in one/all branches, collapsed initial detail and per-branch effective permission sources.
- Add identity with invalid-email rejection; identity alone grants nothing; compact fixed-user role assignment; effective access after assignment; next-step banner clears.
- Direct row-menu edit, persisted renamed identity, updated-from-another-command stale editor and reload.
- Deactivation stops actual effective access; reactivation restores it. Active grants and every original order remain unchanged. Last administrator deactivation fails and leaves identity active.
- Identity-only reader sees no grant rows or mutation options. Branch-only manager cannot edit/deactivate a user whose other active assignment is outside authority. Mixed identity-readable/access-unreadable branches retain scoped grant privacy. Branch-only creation is not offered from all-branch mode.
- Persistence after reload. Actual driver work context remains available.
- Registry at 1440×1000, 1024×768, 768×1024, 390×844 and 1280×600; form at 1440/768/390/1280×600; compact grant at 1280×600. Sticky identity header and fixed form footer verified; no page-level horizontal overflow or browser page errors.
- Fresh default registry, contextual menu and compact default detail screenshots reviewed alongside mixed/read-only and mobile forms.

Domain regression: **RBAC 26 + workspace 6 = 32 passed**. `scripts/verify-role-matrix.mjs` passed again for direct matrix edits, tooltip touch/focus, multi-role atomic save, stale draft, user authority and last-admin guards. TypeScript and production build passed.

Raw results: `docs/research/users-workspace-verification.json`, `docs/research/role-matrix-verification.json`.

## Main files
- `src/workspace/access/UsersView.tsx`: registry, scoped projections and dialog navigation.
- `UserControls.tsx`, `UserRowActions.tsx`: search/filter/sort and user actions.
- `UserDialogs.tsx`: identity/detail/status forms.
- `userView.ts`: identity-authority and scoped grant/effective-access projections.
- `users.css`: scoped list/detail/form styling.
- `AssignmentEditor.tsx`: optional compact user-specific grant flow.
- `AccessManagement.tsx`: shared user workspace surface.
- `MatrixTooltip.tsx`, `matrix-tooltip.css`: shared help presentation.
