# LaundryMoe customer redesign

Approved scope: existing customer journeys only; responsive desktop; new washer/folded-cloth logo; dimensional service icons with thin UI controls. Staff workspaces retain their existing design and assets. React/Vite stays in place.

## Reference interpretation
`docs/design-references/flight-ui.png` supplies the red header, white rounded sheets, gray-green canvas, ticket perforations and quiet typography. `icon-style.png` supplies sculpted red/navy service icons. These are screenshots, not live DOM sources; the following values are deliberately chosen design tokens, not claimed extracted CSS.

## Tokens
Customer-scoped colors: brand #CC291F; brand-dark #AD2018; brand-soft #FCECE9; canvas #F0F3F1; ink #18232D; navy #12336B. White cards, gray secondary labels, distinct semantic success/warning/error colors. Planned Manrope with bundled Inter Latin variable fallback (weights100–900); normal UI uses400–700. Manrope acquisition is blocked in this environment; see FONT_NOTES.md. Body 14–16px; headings 20/28/32px. Spacing 4/8/12/16/20/24/32/40px. Cards 24px radius; large panels 32px; main buttons 20px radius and >=48px height. Soft shadows only.

## Shared classes and interfaces
`BrandLogo({ inverse?, markOnly?, className? })`: new vector symbol + live wordmark.
`ArtIcon({ name, className?, alt? })`: generated transparent image; typed names washer/folded/iron/bed/jacket/sneaker/truck/track/sparkle/gift/grid/clock/pin/hero/courier/empty. Old illustration exports remain compatible for customer consumers.
`customer-page`: root content; `page-body`: max-width 1200px with responsive 20/32/40px gutters; `page-narrow`: readable 720px form; `page-grid`: 1/2/3-column card grid; `ticket-card`: white rounded card with dashed divider/notches; `action-dock`: bottom action panel, mobile fixed and desktop in-flow/sticky as appropriate; `detail-layout/main/aside`: desktop two-column detail; `form-surface`: white rounded form panel.

## Responsive and behavior
<768px: one column, bottom nav with visible labels; >=768px: two-column content; >=1024px: top navigation, max-width 1200px, side summary where useful. No phone hardware frame or mock status bar. Preserve original click/state models, callbacks, validation, draft persistence, map behavior, data and pricing. All focus targets >=44px where practical. Sheets portal into customer shell, mobile bottom sheet / desktop centered 560px, Escape + close button + focus restoration. Transitions 180–220ms; reduced motion respected. No fake flight content, QR codes, or new backend features.

## Asset workflow
Built-in imagegen, one call per icon. Prompt base: "Use case: stylized-concept. Single mobile app icon. Sculpted smooth scarlet #CC291F with coral highlights, white details, restrained navy #12336B accents, slight right-facing perspective, soft upper-left studio light, simple recognizable silhouette, even transparent padding, no black outlines/text/logos/tile/background; genuine transparent alpha." Per-icon subjects live in ASSET_PROMPTS.md. Save selected originals in src/assets/art; optimize copies to WebP while preserving alpha. New logo stays vector. Bundle local font and raster imports to include in PWA cache.

## Validation
TypeScript + production build; browser widths 390/768/1440; navigation, booking five steps, drafts/reload, service search/filter, pricing approval, payment sheet, address form/map, notifications, claims, logout/login; no horizontal overflow; safe-area and dialog keyboard checks; offline shell; staff theme regression. Shell sandbox currently blocks local listening sockets; attempt browser QA through available automation, otherwise explicitly report the limitation.
