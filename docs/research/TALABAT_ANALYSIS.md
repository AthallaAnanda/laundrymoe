# talabat → LaundryMoe: screenshot-to-code study

## Sources inspected

- [Home, orange header](https://mobbin.com/screens/c8a5a8d3-64c1-4485-be71-ca3de3367fc8): address and search inside colored header; compact category tiles; promotional carousel; three bottom destinations.
- [Home with active order](https://mobbin.com/screens/82ee1273-1991-4306-8f27-49c484c5f6b4): categories remain above a short, bordered progress card. Purple is campaign-specific, not the baseline brand.
- [Store browser](https://mobbin.com/screens/fa78e579-22e8-468f-93bf-5dc95ba2c65e): circular category rail, filter chips, compact store rows.
- [Account](https://mobbin.com/screens/33381e33-9c2d-426e-a761-07a5ce15b03d): small avatar and identity; settings action; promotion; unboxed icon/menu rows.
- [Account info](https://mobbin.com/screens/2bd86361-f591-4d9b-9f49-38cf76006d3e): outlined fields, small inline labels, pill Save button.
- [Plan overview](https://mobbin.com/screens/891042e6-38a8-4e03-b5ef-9d682494562f): sections, separators and disclosure rows; not a LaundryMoe subscription feature.
- [Orders](https://mobbin.com/screens/7c5cf558-c212-4fdf-b2d8-db963120687e): dark selected filter chip, bordered cards, narrow status strip, identity row, price and primary action.
- [Tracking](https://mobbin.com/screens/16d8feef-1ce6-41cd-8e5e-5b3f7e1650fa): colored upper region, white ETA/progress card; short supporting sections beneath it.
- [Order details](https://mobbin.com/screens/bd832419-3e23-472d-a705-7ef3fbf64ad0): plain white surface, section separators, receipt/help buttons.
- [Uber Eats pickup tracking](https://mobbin.com/screens/3eedd74f-9224-4cad-bfec-040121ebb5dc) and [delivery tracking](https://mobbin.com/screens/c6a30e0d-0980-429a-a7f5-dc6149b198b1): large map, short status/ETA panel, progress, courier/contact below. Only used when a trip is active.

## Complete flows reviewed

High-resolution images were downloaded from Mobbin's image URLs to `/tmp/opencode/` and all screens examined in numbered contact sheets. This document cites canonical Mobbin links; expiring image URLs are not embedded.

### [talabat: placing an order — 26 screens](https://mobbin.com/flows/ed98d988-eda6-4011-8055-4f5c12d86d21)

| Positions | Observed UI and behavior | Extraction |
| --- | --- | --- |
| 1 | Menu tabs, text left/image right, floating item action | Service list rows |
| 2–3 | Product image, quick choices, required radio choice, quantity + pinned Add item | Service configuration sheet |
| 4–6 | Required size, optional add-ons, recommendations, Add note row | Secondary options behind disclosure; quantity stays visible |
| 7 | Selected count on product; pinned View cart + total | Booking selection and bottom action |
| 8–9 | Cart item, stepper, special request, voucher, payment summary | Short review and optional promo/instructions |
| 10–12 | Map and selected area; address-type chips; address inputs; Save address | Address editor and selected address row |
| 13–16 | Delivery address, timing, tip, horizontal instruction options, payment radios, summary | Timing and handover choices; no copied tip feature |
| 17–19 | Card entry, validation error/success, keyboard, pinned Pay now | Form states; LaundryMoe retains DOKU checkout |
| 20 | Payment summary and pinned Place order | Confirmation footer |
| 21 | Compact last check and edit/confirm actions | Success/confirmation information hierarchy |
| 22–23 | ETA card on orange background, progress, courier, address, promotional sections | Tracking hero, compact courier row; business-relevant content only |
| 24 | Map becomes upper focus; white status card and courier below | Active pickup/delivery presentation |
| 25–26 | Delivered state, complete progress, order/payment details, help | Completion and detail disclosure |

### [Urban Company: adding a service — 23 screens](https://mobbin.com/flows/fa74c21d-380a-4e0d-9ca1-7790fd70b630)

| Positions | Observed UI | LaundryMoe application |
| --- | --- | --- |
| 1–2 | Service menu and configuration sheet | Short service selection |
| 3–7 | Accordion requirements; select one choice; completion gate; pinned price/action | One step at a time, selected summaries, existing validation |
| 8–10 | Benefits and FAQ behind detail scroll/disclosure | Service terms collapsed by default |
| 11–14 | Rating summaries, reviews and read more | Progressive disclosure pattern only; no fabricated reviews |
| 15–16 | Selected quantity and acknowledgement sheet | Selection controls and existing consent |
| 17 | Loading state | State handling |
| 18–22 | Cart, coupons, breakdown, address/slot row, tip/policy, final action | Concise review; optional promo and repeat scheduling |
| 23 | Empty cart and one Explore services action | Empty-state hierarchy |

## Reference-stage code

[`talabat-extraction.html`](../design-references/talabat-extraction.html) is the first code extraction. It preserves reference orange and reconstructs six layout families (home, orders, account, menu, checkout, tracking) before LaundryMoe adaptation. Product photography is represented by placeholders, so it is a layout/interaction study rather than an asset-exact reproduction.

Approximate reference tokens: orange `#FF5900`, white surface, warm tile `#F8F7F4`, peach `#FFEBDD`, border `#ECECEC`; page inset 16 px; cards 12–16 px; primary buttons fully pill-shaped; headings 18–22 px, body 15–16 px. Search is pill-shaped, filters are outlined chips with charcoal selection, menu rows are flat, icons sit in circular back/close controls.

## Mobile content rules

- Home: address, search, six service tiles, one order summary and one booking banner.
- No category prices, large welcome headline, statistics dashboard or repeated explanations on home/account.
- Orders: status, service identity, price and one action; progress belongs in tracking.
- Tracking: current state and ETA first, one required action, optional details/history/help.
- Booking: one task per step, optional choices collapsed, short price/total summary.
- Important labels 15–16 px. Caption 13–14 px only where useful, never a row of microtext.
- Tap targets at least 44 px; keyboard-safe input size; scroll and device safe areas supported.

## Final LaundryMoe adaptation (verified)

- Single-step checkout: the former cart and checkout screens were merged into one
  `CheckoutSummary` at the last booking step. The overview card holds address
  (with map preview and direct pin editing), schedule, handover, and return
  method — each with a pencil edit action. The redundant "N layanan · M kantong"
  row was removed because the "Layananmu" section below already shows services,
  quantities, bag count, and notes.
- Order list follows the talabat reference: status pill + short date on top,
  service identity with order number and expandable service breakdown, then
  price, "Lihat rincian" link, and a pill action ("Lacak pesanan" for active
  orders, "Pesan lagi" outline for completed/cancelled ones). Filters are
  Semua / Aktif / Riwayat with an inline search toggle.
- Tracking shows no LaundryMoe logo anywhere (hero card, payment card, and
  receipt sheet opened from tracking render without the brand mark; the
  downloadable receipt from that sheet omits the logo too). Status card keeps
  title, ETA, compact phase progress, and description, and opens the "Perjalanan
  cucianmu" timeline sheet. Payment card appears only after weighing
  (stage ≥ 4 with invoice/final), shows inspection quantities, payment state,
  deadline countdown, and invoice/kuitansi access. Map is rendered only during
  active pickup/delivery legs; other phases show contextual stage cards.
- Verification: `pnpm build` clean, all 59 automated tests pass (11 auth, 4
  courier, 6 order-options, 17 payments, 7 PWA, 8 tracking phases incl. journey,
  6 workspace), and Playwright QA passes at 320/390/1440 px with no overflow or
  broken images — covering onboarding, home, services, detail, account, orders,
  tracking, journey sheet, payment, receipt download, booking, time sheet,
  unified checkout, pin editor, promo, success, secondary pages, reduced motion,
  and workspace theme isolation.
