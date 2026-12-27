# HomeServiceRail
Target: `src/components/HomeServiceRail.tsx`. Source: talabat Home screens 06/07.

Reference: full-bleed tinted section, strong heading with highlighted phrase, circular catalog arrow, two rows of compact white cards with art/logo on the left and copy on the right; next column peeks from viewport. Screenshot dimensions inform adaptation only, not original computed CSS.

Implementation: cream background #fff3df, 24px block inset, 16px inline inset; heading 21px bold; orange/yellow decorative accent. Native horizontal CSS grid, two rows, column flow, columns min(290px, 85% viewport), 10px gaps. Each card flex row, minimum104px tall, radius16px, subtle border; art well 82px with 68px local service illustration; descriptive text14px, metadata12px.

Data: existing six `Service` records, unit/duration/tagline. Preserve service IDs and callbacks. All displayed prices are existing demo estimates; only show them after an actual coverage result. Guests/out-of-area users see a service-detail affordance and a prompt to choose pickup address. No invented discounts/ratings. Catalog arrow calls `onServices`; card calls `onService(id)`.

Responsive: rail intentionally scrolls internally; page and shell must never overflow. 320px: card width calc(100% - 30px); 440px+: cap290px. Keyboard focuses real button elements and natively scrolls them into view.
