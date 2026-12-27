# Order creation: four-step booking

## Screen analysis and adaptation

References were inspected through Mobbin's MCP screen previews. The implementation borrows the interaction hierarchy rather than food-delivery pricing or payment behavior.

| Reference | Observed screen structure | LaundryMoe adaptation |
| --- | --- | --- |
| [Talabat checkout](https://mobbin.com/screens/4918cd52-367d-4da3-9ad9-e381ddeba895) | White surfaces, lightly bordered address/delivery cards, compact icon-led delivery-instruction tiles, and a persistent pill-shaped primary action. | Address context above scheduling; three visible handover tiles; one persistent booking action. No large map on this input page. |
| [Talabat cart](https://mobbin.com/screens/8f8e4b1d-78c2-419f-9124-3c260e0357af) | Item identity and price sit near compact quantity controls; special requests are subordinate to the selected items. | Service identity, per-unit tariff, square multi-selection marks, and quantity controls revealed only for selected services. |
| [Instacart rescheduling](https://mobbin.com/screens/92c5013e-acc2-40d4-a3e3-36c6219693f0) | A horizontally scrollable date strip sits directly above mutually exclusive time windows. Selected dates and windows are visibly distinct. | Eight date chips for the existing seven-day-ahead policy; available time windows displayed inline. No extra time-selection sheet. |
| [Urban Company requirements](https://mobbin.com/screens/166cfbfe-7ddd-47ee-a5bd-8245f38fcd71) | Completed requirement sections show selected values while additional configuration expands below. A persistent footer completes the selection. | Return method remains visible as a summary with an edit sheet. Recurring pickup is an optional disclosure whose summary displays the active frequency. |

### Visual translation

- White page surfaces, 1px separators, 10–12px card radii, and restrained iconography.
- LaundryMoe's existing customer brand token (`--color-brand`, red) marks active dates, radio controls, checkboxes, and primary actions.
- Existing peach token (`--customer-peach`) provides light selection emphasis and estimate context.
- Bold section headings and smaller gray helper text establish hierarchy without adding banners or shadows.
- Service choice is multi-select (native checkboxes); address, slot, handover, and return method are single-select (native radios).
- All three handover labels remain visible at narrow widths. File names, addresses, and notes can wrap.
- Horizontal scrolling is limited to the date strip; selecting a visible date does not unnecessarily reposition the strip.

## Information architecture

1. **Alamat:** verify exact-address coverage before service configuration. Show saved addresses and coverage status; branch/radius details remain secondary.
2. **Layanan:** select multiple services, enter estimates or choose branch weighing, and declare bag count before slot-capacity checks.
3. **Penjemputan:** address context → date → inline time slots → handover → return method → optional recurring pickup.
4. **Ringkasan:** review services, fulfillment, promo, and estimated costs before confirming pickup.

The schedule precedes handover because availability helps users decide whether they can meet the courier.

### Conditional requirements

- Direct handover: optional note.
- Deposited handover: identifying instructions of at least five trimmed characters.
- Unattended handover: identifying instructions, a placement photo, and sealed-bag confirmation.
- Slot availability retains branch, date range, cutoff, stop-count, and unit-capacity checks.
- Selecting a different date clears the time selection. Switching address preserves a slot only when its branch is still correct.
- Recurrence remains an explicit opt-in. Future occurrences still require confirmation.
- Payment is not collected during booking; invoice issuance follows branch weighing.

## Editing and persistence

`BookingPickup.tsx` presents the merged page; `Booking.tsx` owns booking state and validation.

Checkout edits retain direct-return behavior:

- Service edit opens the service page.
- Schedule and handover edits scroll/focus their corresponding sections.
- Return-method edit opens its selection sheet and restores focus to the editing action.
- Recurring edit opens its disclosure and focuses that section.
- Saving returns directly to review. Editing never reintroduces a sequence of required navigation through unrelated steps.

`bookingFlow.ts` versions the persisted step index. Version 2 maps the legacy five-step flow as follows:

| Legacy index | New index | Destination |
| --- | --- | --- |
| 0 | 0 | Alamat |
| 1 | 1 | Layanan |
| 2 | 2 | Penjemputan (handover target for checkout edits) |
| 3 | 2 | Penjemputan (schedule target) |
| 4 | 3 | Ringkasan |

Current index 3 is never interpreted again as legacy scheduling. Migration preserves services, notes, photos, addresses, slots, recurrence, and promo data. A selected date without a slot is also persisted. Guest draft transfer explicitly targets new review index 3 and resets checkout-edit mode; agreement and eligibility are rechecked after authentication.

## Verification

- Five automated migration regression tests cover old step mapping, idempotence/data preservation, edit targets, current-version targets, and malformed storage.
- Authentication tests verify transfer to versioned review and account isolation.
- Chromium interaction checks cover the complete booking, all handover requirements, inline slot selection, capacity invalidation, checkout edit targets, selected-date persistence, legacy drafts, guest authentication transfer, and final order persistence.
- Responsive checks cover 320, 390, 768, and 1440px viewports, including the horizontal date strip.

Verification on 13 October 2026: production build and Chromium booking scenarios pass. The full sequential automated suite reports 72/74 passing; the two existing failures in `scripts/pwa.test.mjs` still require the old onboarding `care` and `return` illustrations, which the current onboarding no longer imports. Booking migration and authentication tests pass.
