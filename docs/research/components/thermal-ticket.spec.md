# Thermal ticket specification

Target src/workspace/OrderTicket.tsx and dedicated src/workspace/ticket.css, small QR helper/dependency if needed. Interaction: click preview, choose bag/package/all/one identity, browser print request, audit print/reprint. Reference appearance: LaundryMoe own brand; N/A original reference ticket (feature-specific adaptation).

## Public contract
Default export component props `{order: Order; run: Run; compact?: boolean}`; internal modal uses kit.Modal/ModalPresence. Import `getOrderContainers(order,kind)` from ../operations; `recordTicketPrint(orderId,kind,containerIds)` from ../prototype. Order fields per operations-domain.spec.md. Don't edit domain, Workspace, OrdersPanel, Production (other builders own them).

## Layout
- Physical page thermal80mm, printable content72mm with4mm margins; auto length. Black/white readable logo, bold order code, branch, customer, bag/package code + sequence/count, creation/print time Asia/Jakarta, lines with actual qty or clearly labeled estimate, handling note, custody/storage if known. Never print customer contact/address unnecessarily on bag.
- QR actual standards-compliant encoded internal lookup URL. Use qrcode dependency if needed; no external QR API. URL `${location.origin}${location.pathname}?workspaceOrder=encodedOrderId&container=encodedContainerId#admin`; main builder handles scoped lookup. Query encodes identifiers only.
- Labels per container, not one identical label copied N times. Allow bag at intake, package after packing only. Immutable IDs on reprint; legacy deterministic fallback via helper.
- Escape all text via React rendering; note wrapping/long code safe. Exclude invoice fees and sensitive payment data; show service quantities and clear finalized/estimate marker.
- Print isolated document/iframe with self-contained styles, official local logo and QR image; must wait for images/fonts, avoid popup blocked and unrelated app UI. Hidden iframe lifecycle cleanup after print incl cancelled dialog; no unsafe raw text HTML injection. Browser print request logged truthfully, not claim successful physical printing. Optional rendered React printable surface with @media print acceptable if verified and scope isolated.
- Failed window/iframe/QR load gives visible error; selection stale order/IDs rejected by command before print.
- Printer instruction:80mm/100% scale/disable browser headers and footers. Preview on desktop/tablet/mobile; max width in modal; no document overflow. `compact` shortens button label only.
## Assets
Reuse official BrandLogo/assets, no external images downloaded. CSS of preview uses inherited workspace theme; printed logo monochrome/high contrast.
## Tests
Verify QR decodes to scoped order URL, multi-package labels unique, actual vs estimated marking and print styling at80mm. Add small meaningful tests only if useful. npx tsc --noEmit once domain available. Do not commit; direct edits in owned files.
