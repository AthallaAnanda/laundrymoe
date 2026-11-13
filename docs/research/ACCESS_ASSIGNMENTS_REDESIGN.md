# Penugasan akses — reference-first redesign

## Mobbin research and extraction boundary
Mobbin MCP searches preceded implementation. References reviewed:
- [Okta role assignments](https://mobbin.com/screens/38f7ebb4-a9cc-49a6-a301-9c5ac5887545): focused assignment list with user identity, role, search and filters.
- [Okta administrator assignment form](https://mobbin.com/screens/abcb7b47-d2ad-4ab7-ac8c-4c4e16cd52d1): user selection followed by role/resource-scope pairing and preview.
- [7shifts employee assignments](https://mobbin.com/screens/90833d31-183a-4359-8bcf-b0cc23221b68): explicit location and role relationship.

Full-resolution original images, before captures and final screenshots are in `docs/design-references/access-assignments/`. Mobbin provides raster reference screens, not original Okta/7shifts application source. The observed hierarchy was reconstructed as React/CSS using LaundryMoe's actual user–role–branch grants. `docs/research/access-assignments-local-extraction.json` stores **local LaundryMoe** table DOM/computed-style evidence, explicitly labeled as local reconstruction.

## Before
The page used a card-contained table with always-expanded user/role/branch/status controls. Technical grant IDs dominated row metadata; inactive account/role context was secondary to an active/revoked badge. Creation/edit/revocation forms mixed all preview/work details with actions inside the scrolling body. Edit previews considered new branch selections but omitted scopes losing access after a branch was removed.

## Delivered workspace
- Shared project header and **Semua / Efektif / Tidak efektif / Dicabut** views with authorized scope counts.
- A readable table with user/contact identity, actual role, paired branch scope, effective status, stored update time, detail and authorized edit actions.
- Effective classification evaluates the individual assignment on readable branches. Active grants with inactive/missing users, inactive/missing roles or no effective permissions are distinct from revoked history. Overlapping grants are not falsely presented as ineffective simply because another grant also supplies the same permission.
- Search by readable user/contact, role and scope; `/` keyboard search, clear/Escape/reset. User, role and branch filters use an anchored panel. Sort by stored update time, username or role in both directions, with missing times last.
- Dotted tooltip help explains branch scope and assignment status. Global scope is displayed only when the corresponding access/user/role read authority is explicitly global; otherwise only readable concrete branches are shown.
- Shared white canvas, Inter, neutral thin rules, readable identity/role labels, red primary actions and rose selected states. Table header and identity column remain pinned; the table owns bounded scrolling without a separate mobile card tree.

## Detail and forms
- Focused detail shows actual identity, role, readable scope, active/revoked grant state, access explanation and original creation/update timestamps. Technical assignment ID and detailed effective-permission source views are expandable.
- Create flow selects user, role and branch. Edit keeps the original user fixed, making changes to role/branch scope explicit; use a new assignment for a different user.
- Role choices show unavailable authority states. Branch options show eligibility based on the full permission closure and grant authority. Global scope is a separate exclusive selection, not an interpretation of the workspace's All branches filter.
- Live access preview appears directly beneath the selections. It combines the user's other active assignments and shows before → after permission counts. Detailed permission/source inspection is available on demand.
- Edit preview includes the union of original and proposed readable branches, so removed-branch access loss is visible alongside added-branch gains.
- Exact duplicate active user/role/scope combinations are blocked in the form with an explanation to edit the existing grant. Overlapping-but-different assignments remain additive. This is a UI guard, not a new domain schema/command constraint.
- Unchanged edits cannot save. Identity/role/grant active-state, current grant authority, dependency closure and concurrency snapshots remain validated.
- Stale grant and changed role definition block save. Explicit reload updates the grant baseline or acknowledges the latest selected-role definition. A grant that has become revoked stays noneditable after reload.
- Save and Cancel live in the shared fixed dialog footer. Successful save opens the updated detail and resets the registry to the full view; successful revoke reveals the revoked-history view.
- The same editor supports the user page's fixed-user flow. Its permission preview stays collapsible and the user's existing list/detail navigation remains intact.

## Revocation and business rules
- Revoke detail first previews the actual before/after user access on the readable assigned branches. If another active grant still supplies a permission, the preview retains it (tested 3 → 3 rather than a false 3 → 0).
- Only this grant is revoked. Identity, other grants, order state, custody and work history are retained. Actual work/courier custody context is shown when readable.
- Whole-original-scope authority remains required to edit/revoke, including unseen scopes. Hidden branch selections are preserved; the form does not leak hidden branch names or remove those scopes.
- Read-only viewers receive readable detail but no mutation actions. Branch-limited grantors cannot grant permissions they do not hold or mutate global/multibranch assignments beyond their authority.
- Existing `saveRoleAssignment`, `revokeRoleAssignment`, permission closure, timestamp concurrency tokens, audit actor and last-global-admin protection remain authoritative. No grant schema, role permission policy or backend mutation command changed.
- Losing all grantor access while a form is open immediately blocks the action or removes the workspace via the existing shell, rather than permitting a stale submission.

## Verification
`scripts/verify-access-assignments.mjs` passed using isolated QA identities/roles/grants created through existing commands:
- View counts and effective/ineffective/revoked states, including inactive user, inactive role and empty role.
- Search/empty/reset, role/user/branch filters, bidirectional user sorting and dotted scope help.
- Explicit user–role–branch detail; scoped/global labeling; read-only and hidden-scope action/privacy checks.
- New grant's 0 → 2 live preview is draft-only; saved grant gives actual access only on the selected branch.
- Duplicate active grant guard, removed+added branch preview, actual effective access after scope change.
- Changed grant/role-definition snapshot rejection and reload; unchanged draft remains unsaved.
- Overlap-aware revocation, retained effective permission from another grant, revoked history and reload persistence.
- Exclusive explicit global grant; no global option or undelegated role choice for branch-only manager.
- Last active global administrator revoke fails and retains the grant. Revoked grantor loses form authority. Courier custody/work context remains visible without operational mutation.
- Every original order remains unchanged across the full test flow.
- Registry at 1440×1000, 1024×768, 768×1024, 390×844 and 1280×600. Create/edit form at 1440/768/390/1280×600, including fixed footer and no dialog content overflow. Pinned identity column/header verified. No document-level horizontal overflow or browser errors.
- Final default registry, desktop/mobile form, removed-scope preview, overlap revoke and read-only screenshots visually reviewed.

Regression:
- **RBAC 26 + workspace 6 = 32 domain tests passed.**
- `scripts/verify-users-workspace.mjs` passed with the replacement grant form: create user → fixed-user role assignment → edit/stale reload → deactivate/reactivate, mixed/hidden scope guards and actual effective access retained.
- TypeScript/production build passed.

Raw evidence: `docs/research/access-assignments-verification.json`, `docs/research/access-assignments-local-extraction.json`, `docs/research/users-workspace-verification.json`.

## Main files
- `src/workspace/access/AssignmentsView.tsx`: registry, scoped status views and navigation.
- `AssignmentControls.tsx`: search/filter/sort.
- `AssignmentEditor.tsx`: compact user/role/branch editor with current authority and concurrency validation.
- `AssignmentPreview.tsx`: reusable total-user effective-access comparison and optional permission source detail.
- `AssignmentDialogs.tsx`: grant detail and overlap-aware revoke.
- `assignmentView.ts`: status, duplicate, scope eligibility, preview-union and timestamp projections.
- `assignments.css`: scoped list/form/detail styling.
- `src/workspace/AccessManagement.tsx`: shared assignment workspace surface integration.
