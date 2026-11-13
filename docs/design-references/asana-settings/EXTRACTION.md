# Cabang, Data Induk & Kebijakan — Asana visual extraction

## Reference research through Mobbin MCP

Searches: “Asana project list with sidebar navigation, page tabs and table of items” and “Asana settings page with navigation tabs and configuration fields”.

| Reference | Saved full-resolution image | Extracted pattern | LaundryMoe implementation |
| --- | --- | --- | --- |
| [Asana portfolio](https://mobbin.com/screens/8090ad93-eeb8-4eb9-8a48-0288e8943fc2) | `asana-portfolio.webp` | Project heading, underlined views, compact toolbar, horizontally aligned property columns | Branch directory, branch identity, location, hours, radius, and service columns |
| [Asana grouped/searchable list](https://mobbin.com/screens/88702db9-a6d3-4515-a42b-86c0d615ee03) | `asana-list.webp` | Search above records, lightweight dividers, properties separated from primary names | Master record table, status filters, category navigation, contextual edit/archive actions |
| [Asana account settings](https://mobbin.com/screens/a4e1bf2c-c29e-4366-a5fd-4b1926b93088) | `asana-settings.webp` | Settings categories, label/description hierarchy, right-aligned values, section dividers | Operational/customer/governance policy groups, expandable explanations |

Mobbin supplies raster screen references, not the source code of Asana. The JSX/CSS is reconstructed from the inspected screen anatomy and adapted to the existing LaundryMoe React architecture. Downloaded images are design evidence, not application assets.

## Extracted code structure

Implementation: [`src/workspace/SettingsWorkspace.tsx`](../../../src/workspace/SettingsWorkspace.tsx) and [`src/workspace/settings-workspace.css`](../../../src/workspace/settings-workspace.css).

```tsx
<section className="ws-workspace settings-workspace">
  <WorkspacePageHeader title="…" subtitle="…" icon={Store} />
  <SettingTabs items={views} value={view} onChange={setView} label="…" />
  <div className="settings-toolbar">
    {/* Scope/status filters + SettingSearch */}
  </div>
  {/* Branch table / coverage cards, master category layout, or policy sections */}
  <footer className="settings-footer">{/* Result count and scope */}</footer>
</section>
```

- `SettingTabs`: icon/text/count views; red underline for the selected view.
- `SettingSearch`: labelled search control with an explicit clear button.
- `SettingNote`: contextual explanation of business behavior and sandbox configuration.
- `BranchIdentity`: outlet icon, branch name, and stable branch code.
- `Status`: dot plus text for active/archived states.
- Existing `Action`, `Modal`, `ModalPresence`, `Field`, and `WorkspacePageHeader` preserve dialog behavior and workspace consistency.

## Visual adaptation

- LaundryMoe red `#e60023` for primary actions and active views; pale rose for outlet icons and selected categories.
- White working surface, charcoal existing navigation, subtle gray table rules, warm contextual notes.
- Existing locally hosted Inter workspace font; compact typography with stronger primary text and secondary explanations.
- Category rail becomes a horizontally scrollable control on mobile; wide tables remain scrollable within their labelled region. Coverage cards change from three columns to two and then one. Policy explanations reflow to a stacked mobile layout.
- Settings use the workspace's vertical scrolling area so large catalogues and expanded policy details remain reachable.

## Business mapping

### Cabang & cakupan

Uses `store.branches`, branch scope, and `branches.read`. Directory search covers branch name, code, address, and services. Region filters, result counts, and detail dialogs use the accessible subset. Coverage cards are explicitly labelled as radius illustrations, not geographic boundaries. Radius, hours, services, coordinates, and selection priority come from actual branch records.

### Data induk

Uses `state.masters` and the existing category/module mapping. Each visible category follows read permission within the selected branch scope. Global create/update/archive permissions remain required for organisation records; mutations continue through `change` and `run`, retaining audit and error feedback. Search, status filters, A–Z sorting, category changes, create/edit, archive, and reactivation are implemented. The editor identifies the category and sandbox context and validates nonempty name/value fields.

### Kebijakan

Cutoff, delivery hours, and claim hours read `state.policies`. Capacity is accurately described as the initial slot baseline (8 stops / 12 load units). Other entries explain parallel production/payment, QC permission, claim/refund separation, and sandbox configuration. Native `details` elements expose additional explanations with keyboard support.

## Verification

- `npm run build`: passed (TypeScript, Vite, and PWA generation).
- Browser QA at **1440 × 1000**, **768 × 1000**, and **390 × 844**: no document/workspace horizontal overflow; tables and category strips scroll in their own regions.
- Verified branch region filter, code search, clear search, detail dialog, coverage view, and single-branch scope.
- Verified master create/edit/archive/reactivate, status result counts, category changes, and empty search results.
- Verified a branch-scoped reader can browse but has no organisation create/edit/archive controls.
- Verified policy category changes, keyword search, and expandable explanations.
- No browser runtime errors during these checks.
- `npm test`: one unrelated existing failure in `scripts/tracking-sections.test.mjs`, “location follows custody…”. Its fixture is fixed to `2026-10-14T12:00:00+07:00`, while runtime deadline evaluation uses the current time. Confirmed the same file passes **7/7** with `Date.now` pinned to its fixture time; tracking source/tests were not modified.

Representative captures: `branches-desktop.png`, `branch-detail.png`, `coverage-desktop.png`, `master-desktop.png`, `master-editor.png`, `policies-desktop.png`, and the `*-1440.png`, `*-768.png`, `*-390.png` responsive captures in this folder.
