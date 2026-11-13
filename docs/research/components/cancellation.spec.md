# Cancellation — talabat reconstruction and LaundryMoe policy

## Source / analysis
Exact supplied result: https://mobbin.com/screens/a02eeba5-8d85-4d80-866f-0050e2fb63c3.
Confirmation: https://mobbin.com/screens/6fecc1f9-bba1-48f2-b759-37b478f98467.
Complete five-screen flow: https://mobbin.com/flows/24df01d1-a4fb-4955-8867-8f64bf1d6c69.
Downloads: `docs/design-references/talabat-cancellation/`. Native screenshots do not expose computed CSS or animation timing; values are adapted from visible hierarchy.

Result: pale pink upper band, circular close, white rounded status card overlapping the lower band; red cancellation title and one plain explanation, no regular progress icons. White outlined financial card with three divider-separated rows. Flat address and item summary below. Two pill actions at the bottom. Confirmation uses a bottom sheet, top-left close, short question/explanation, financial row and equal-width keep/cancel actions.

First reconstruct the reference hierarchy/text/orange in a standalone HTML study, then implement LaundryMoe components. Do not add talabat food/refund data to the application.

## Cancellation cutoff
Interpretation: at least two hours before the **start** of the selected pickup slot. Exact boundary included. Example pickup10.00–12.00 WIB permits customer cancellation through08.00 WIB;08.00.00.001 is too late. Timezone is Asia/Jakarta/+07:00.
Use canonical timestamp derived from actual slot day/start, persisted as pickupAt when creating/rescheduling an order; recover old orders by matching stored slot labels. Unknown schedule fails closed rather than guessing a year from a short human label.
Preserve operational rules: self-cancel only pending pickup(stage0), not cancelled/rejected/paid/finalized, and not locked/departed for dispatch. Existing staff returned-goods closures remain available and are not mistaken for customer self-cancel.
Enforce in updateOrder against the persisted previous record and current time; changing pickupSlot/stage/pickupAt in a cancellation payload must not bypass the cutoff. Recheck at confirmation, return an inline error if the window/dispatch state changed. Preserve cancellation timestamp, reason and actor; repeated requests are idempotent. Do not allow undo or replacing recorded cancellation metadata.
Cancellation atomically removes pending batch references, releases capacity via existing !cancelled slotUsage and records one audit/notification. Cancelled orders cannot enter dispatch. New timestamps cannot be supplied arbitrarily by the customer.

## LaundryMoe UI
Entry: a visible cancellation action for scheduled orders, cutoff caption, disabled state with current reason after deadline/dispatch lock. Keep schedule/note editing independently available according to existing rules.
Sheet: flat radio reasons; optional custom reason required for Lainnya. Next opens compact confirmation with pickup/deadline/reason and keep/cancel pills. Existing Sheet accessibility/focus/Escape/drag handling.
Result: pale red band and overlapping service/status card; cancellation reason and recorded time, released pickup status, original address and service quantities, detail/reorder footer. No gray normal progress strip. For eligible unpaid pre-pickup orders, communicate no payment and no automatic refund claim. Historic paid/pending cancellations refer to actual recorded payment and support rather than fabricate refunds.
Colors: LaundryMoe red #e60023 / dark red, pale peach/pink surfaces; neutral borders. Existing local service illustrations, Inter and icons.
Verify320/390/768/1440 and landscape, cutoff rollover, stale confirmation, reload, ownership, duplicate submissions, capacity release, draft batches, locked dispatch and no phantom refund.
