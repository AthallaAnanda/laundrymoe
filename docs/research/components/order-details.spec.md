# Detail pesanan — talabat reference

## MCP references
- https://mobbin.com/screens/bd832419-3e23-472d-a705-7ef3fbf64ad0 — Order Details: compact merchant identity, date/order ID captions; address section with bare location icon; thin separators; item summary with right-aligned amounts; receipt and help pill actions.
- https://mobbin.com/screens/27e8d95e-1473-4a8f-8693-c669d95bd96e — receipt viewer. Retain existing receipt flow, not a new document viewer.
- https://mobbin.com/screens/6fc0be6a-5b8b-4ea4-ab7e-a0bb3997a982 — delivered summary/support: order identity, compact item/quantity, payment total, order ID and Help Center.

Two high-resolution design images saved to `docs/design-references/talabat-order-details/`. Native screenshots do not expose computed CSS; styling values are web adaptations.

## Comparison and adaptation
The current LaundryMoe sheet nests padded cards inside an already padded sheet, producing inconsistent alignment and large gaps. The neutral ID block dominates while fulfillment labels repeat addresses. Quantity shares a line with the item name; invoice action splits the financial breakdown before the total. Shipping bag uses a wallet icon.

Use one common20px inset with divider-separated sections. Service illustration42px, service name16px, date12px and ID12px make a compact identity row instead of a large gray ID panel. Section headings17px/650. Pickup/return rows have small standalone red icons, muted12px labels, prominent14px values and full13px address text. Avoid repeating an identical return address: say `Ke alamat jemput · <label>`. Schedule/bag metadata sit in two columns, with stacking on narrow screens. Shipping bag uses ShoppingBag. Long notes are disclosed.

Billing: existing canonical invoice lines, quantities on their own secondary line, amounts right-aligned/tabular. Fees and voucher rows precede the total. Warm light total strip distinguishes total estimate/final amount; unknown-weight amount is labeled `Subtotal diketahui` with explanation. Estimated/final/paid/pending badges use actual state, never payment method. Preserve initial-estimate comparison and discount calculation.

Actions: payment only when tracking allows it; outline invoice/receipt pill then help pill. Reuse existing callbacks and accessible Sheet close/focus/scroll behavior. Preserve recurring settings, next booking, claim/help and immutable billing rules.

Targets: `src/components/OrderDetailsContent.tsx`, `src/screens/OrderDetail.tsx`, `src/order-details.css`. Keep520px PWA shell; verify320/390/768/1440 and landscape, estimated shoe order matching screenshot, unknown weight, promo/final/paid/pending, branch return, multiple services, long addresses and recurring settings.
