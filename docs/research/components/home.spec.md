# LaundryMoe Home — talabat adaptation

## Source and extraction
- Exact flow: https://mobbin.com/flows/9a66a184-32f4-49d6-ba4c-ae81bca711cc, retrieved through Mobbin MCP (`talabat Home`, iOS).
- All eight high-resolution images downloaded to `docs/design-references/talabat-home/` using MCP image URLs.
- These are native app screenshots. Original DOM, computed CSS, timing, and responsive breakpoints are not exposed. Values below are implementation choices based on the images, not claimed extracted CSS.
- Screenshot 01: purple campaign header/search; four-by-two tiles with floating black badges; lavender two-row offer rail; orange pinned delivery promotion; three-item nav.
- Screenshot 02: orange address/search header with subtle wave; same tiles; large cream illustrated promotional carousel with three dots; next beige section partially visible.
- Screenshot 03: purple campaign variant; featured active-order card between categories and merchandising, five-like journey markers and green status label.
- Screenshot 04: same card after delivery, journey fully colored.
- Screenshot 05: dimmed home with a review bottom sheet. LaundryMoe has no rating submission feature, so this state is not added.
- Screenshot 06: carousel followed by peach section with two-row horizontal product cards, then a white brand rail.
- Screenshot 07: beige discovery rail, two redemption shortcuts; promotional dock remains above nav.
- Screenshot 08: bottom of discovery, redemption shortcuts, compact family banner.

## Target and hierarchy
Target: `src/screens/Home.tsx`, `src/home.css`.
1. Red address/search header with LaundryMoe campaign sticker and wavy lower edge.
2. Four-by-two categories: the existing six services, pickup action, complete catalog. Black floating badges on selected tiles.
3. Featured active order, when present. Existing status priority and real progress are preserved; returned/cancelled orders excluded.
4. Illustrated three-panel carousel (HomePromos).
5. Full-width cream discovery section with two-row horizontal service cards (HomeServiceRail).
6. Two shortcut cards: available vouchers and service catalog.
7. Three illustrated steps explaining pickup, inspection/care, and handover; initial prices are estimates.
8. Pinned red pickup CTA, inset above the existing customer bottom navigation.

## LaundryMoe mapping and data
- Palette: brand red #e60023, deep red #a9001a, orange #ff7900, yellow #ffd21a; cream/pale-red supporting surfaces; #242424 text.
- Existing local Inter, brand SVG and red 3D laundry assets. No talabat brand/food assets in application code.
- Address, unread count and profile from customer store. Coverage resolves from the actual saved pin, never a hardcoded nearest branch.
- Service details from `services`; show demo tariffs only with a covered address. Otherwise show `Pilih alamat untuk melihat tarif`; final amount follows inspection.
- Promo titles, amounts, minima and caps from `vouchers`. HALOMOE shown only before any non-cancelled customer order. Choosing a voucher calls existing booking with `BookOpts.promo`; checkout validates it again.
- No fabricated free deliveries, ratings, reward balance or subscription plan.

## Visual implementation values
Header: 16px side inset; 48px search pill; brand sticker beneath, 40px high; wave 10px.
Category grid: four equal columns, 8px gap, 32px top/24px bottom inset; tiles 94px minimum, 15px corners; local images 48px; 12px labels. Above 440px use 56px images and 13px labels.
Section headings: 21px/1.25, weight750, -0.035em; body 14px/1.5. White and cream sections alternate rather than all cards sharing a single neutral surface.
Dock: shell-relative absolute bottom `68px + safe-area`; minimum 62px; red with yellow emphasis, white circular arrow. Page bottom padding reserves dock plus nav.

## Interaction model
- Native vertical scrolling. Address starts booking at its existing address step; category/service opens service detail; search submits catalog query; notification opens existing inbox/auth.
- Carousel is native horizontal snap scrolling with explicit previous/next and dot buttons. No original autoplay can be established from still images; none assumed.
- Discovery rail is native horizontal scrolling, click opens each service. Its overflow stays inside the rail.
- Voucher shortcut opens existing accessible Sheet; each voucher starts booking with its code. Sheet Escape, backdrop, focus and drag behavior reuse the current primitive.
- Dock starts booking. Hover/press transitions 160ms; reduced motion follows global stylesheet.

## Responsive behavior
The reference is iOS only. Retain current 520px PWA shell on tablet/desktop. Test 320/390/768/1440px and landscape. Grid remains four columns; images/labels shrink at 320px. Carousel and discovery rails scroll within the shell. Dock never covers last content or nav.
