# TokenTable and TokenExporter specification

## Overview
- Targets: `brand guideline/components/TokenTable.tsx`, `TokenExporter.tsx`, `tokens.css`.
- Interaction: click-driven scope, format, copy and download; native details show/hide.
- Reference: DesignMD SSR Color Tokens table and Export tokens panel. Live reference screenshots/computed values unavailable (403); use this explicitly adapted visual contract.

## DOM and styling contract
- TokenTable props: `scope: TokenScope`, `onScopeChange: (scope: TokenScope) => void`, `notify: Notify`.
- TokenExporter props: `scope: TokenScope`, `notify: Notify`.
- Import types from `../types`, tokens + scopeLabels + exportTokens from `../tokens`, helpers from `../lib`.
- Namespaced classes prefixed `token-`. Main theme vars provided: --doc-bg (#faf9f6 light), --doc-card (#fff), --doc-ink (#252422), --doc-muted (#817e77), --doc-line (#e7e5df), --doc-accent (#e60023), --doc-soft (#fff0e9), --doc-code (#f6f5f1).
- Heading eyebrow: 10px, 600, .12em tracking, uppercase. H2 22px / 1.3, 650, -.04em. Supporting text 12px.
- Card border 1px var(--doc-line), radius 12px; table columns token/hex/role, padding 12px 16px, body 12px. Swatch 16x16, radius4.
- Reference SSR declares table 12px body, uppercase 11px labels, 12px wrapper radius, code max-height340px; these are source-class evidence, not live computed measurements.
- Scope selector: three buttons Customer UI, Brand / global, Beranda; aria-pressed on current; selected white/light or dark inverted per theme. Mobile wraps.
- Export details closed by default; summary eyebrow and short description, Show/Hide in Indonesian. On open: CSS/Tailwind/JSON format buttons, filename, Unduh and Salin controls, pre code max-height340px. CSS selected initially.
- CSS transitions150ms for color/background/border, no dramatic motion.

## Data and behavior
- Render exact `tokens` for selected scope; copy HEX on button click. Label copy accessibly including token name and value.
- A note explains customer #D92D20, brand #E60023, home override; preserve scope separation.
- Export content from `exportTokens(scope, format)` exclusively, not hand-maintained strings.
- Copy uses copyText; toast success only on true; on false notify manual-copy instruction.
- Downloads use downloadText(content, filename, mime).
- No new app state/store, backend or dependency.
- Keyboard support: real buttons and native details, clear focus, semantic table, aria-pressed format options.

## Responsive
- 1440px: full reader width table and right-aligned scopes.
- 768px: header wraps, table remains 3 columns.
- 390px: horizontal overflow contained in table wrapper; role can wrap; scope selector fits/wraps; code scrolls within card, never page overflow.
- CSS must support dark documentation via vars; no selectors targeting app outside token components.

## Assets and content
- No image assets. Use lucide-react Copy, Download, Check, ChevronDown as useful.
- Labels in Indonesian; variable names remain as source.
- Verify `npx tsc --noEmit` before completion.
