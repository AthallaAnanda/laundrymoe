# Jadwal & kapasitas — Asana-inspired calendar workspace

## Reference-first research
Mobbin was searched before editing. Reviewed references:
- [Asana weekly calendar](https://mobbin.com/screens/0a4a45de-8e2d-42fb-aac5-7258331b3059): compact scheduled entries, day columns, date controls and project view tabs.
- [Asana calendar grid](https://mobbin.com/screens/ef07d86d-e31b-4f0a-97d6-2aeb549cae71): fine grid lines and restrained event color.

Full-resolution originals, the before capture and verification screenshots are stored in `docs/design-references/asana-scheduling/`. Mobbin supplies raster screenshots, not original Asana source/computed CSS. The application reconstructs their hierarchy using existing LaundryMoe workspace components and tokens.

## Before
`Scheduling.tsx` displayed a date input and two large slot cards per branch. Open slots were labeled active even after booking cutoff or when full. Capacity editing used a generic form with its submit button inside scrolling content. There was no multi-day overview, utilization comparison, search/filter/sort or reservation context.

## Delivered design
- Shared project header and flat underlined **Pekan / Daftar harian** views.
- Pekan shows seven consecutive days starting at the selected date. Entries represent stored branch slots only; no schedule is fabricated for empty days. Day headings open the corresponding daily list.
- Date picker, previous/next period and Hari ini navigation. The daily list moves one day at a time; the calendar moves seven days. An empty period offers return to today.
- Compact period summary: recorded slots, used/maximum stops, used/maximum load units and slots not accepting new bookings. Summary covers the authorized date period; footer/result counts cover filtered records.
- Calendar entries show real time range, availability and independent stop/load utilization bars. All-branch mode additionally labels every entry with its branch. Day headings remain pinned while the calendar scrolls.
- Daily semantic table: slot/branch, date, stop capacity, unit capacity, WIB cutoff, availability and action. First identity column/header remain pinned. Horizontal/vertical overflow belongs to the table/calendar, not the page.
- Search by authorized branch/time/slot ID with `/` shortcut, clear/Escape behavior, availability/time filter popover and removable conditions/reset.
- Daily sorting by time, branch, stop utilization or load utilization in either direction. Utilization compares percentages, not raw counts with different limits.
- Centered slot inspector with actual reservation counts, remaining capacity, cutoff, open/close control, integer limit fields, inline validation and a remaining-capacity preview. Save/Cancel footer stays visible while content scrolls.
- Readable reservation entries identify customer, pickup/delivery leg and load units. Order links open the existing authorized detail pane. Users with scheduling-only access receive aggregate counts without order identities or customer names.
- Existing white canvas, Inter, red/rose active states, thin table/grid rules and subdued metadata. Tablet/coarse-pointer controls use 44px targets. Shared dialogs/popovers retain keyboard/focus/reduced-motion behavior.

## Availability and operational semantics
- Status priority: explicit **Ditutup** → **Lewat batas** → **Penuh** → **Hampir penuh** → **Tersedia**.
- Cutoff uses the actual slot day/start and `policies.cutoff` minutes in Asia/Jakarta. Display refreshes every 30 seconds and on window focus; booking commands continue to recheck current time independently.
- Full means either stop or load capacity is exhausted. Near-full is an informational threshold of 75% on either dimension and does not alter booking eligibility.
- Opening an expired/full slot does not claim it is bookable. Explicit closure and time/capacity eligibility are distinct.
- Capacity form preserves the existing 1–8 stop / 1–12 unit limits and refuses values below current reservations. Its minima and disabled/error states update when new bookings arrive while the form is open. Save rechecks current usage.
- Open/close updates only the selected slot. Existing orders, assignment, custody and reservations are retained. Capacity changes likewise do not rewrite reservations.
- Existing `change` authorization, offline guard, audit actor identity and persistence remain authoritative. UI mutations are per-record `scheduling.update`; views require scoped `scheduling.read`. Mixed branch grants are checked independently per slot.
- The reservation predicate formerly inside `slotUsage` was extracted unchanged into `slotReservations` in `src/prototype.ts`, so inspector entries and booking capacity use one source. It retains the original exclusion of cancelled/failed visits and original stage/branch/schedule matching. Bed cover load accounting continues through `loadUnits`.

## Verification
`scripts/verify-asana-scheduling.mjs` passed with isolated command-created reservations and a controlled browser clock:
- Weekly/daily navigation, day-header drill-down, unknown-date empty state, keyboard search, filter/clear and both utilization-sort directions.
- Available/near-full/full/closed/cutoff states; exact WIB cutoff transition refresh without reload.
- Invalid/fractional/out-of-range limits and limits below used counts cannot save or mutate state.
- Incoming booking while inspector is open raises capacity minima and blocks the previously valid draft. Saving updated minima produces the correct full state and actor audit.
- Bed cover contributes its extra load unit. Closing/opening retains actual orders/reservations; closed-slot booking is rejected.
- Reservation order link, persistence after reload, scheduling-only privacy/action masking, direct unauthorized command rejection and mixed editable/read-only branch grants.
- Weekly canvas at 1440×1000, 1024×768, 768×1024, 1280×600 and 390×844. Daily table at the first four sizes. Inspector at 1440/768/390/1280, including fixed footer; all-branch calendar at 1440/768/1280. No document-level horizontal overflow or browser page errors. Pinned calendar day headings and table identity header verified.

Domain regression passed: cancellation 10 + branch delivery 5 + RBAC 26 + workspace 6 = **47 tests**. `scripts/verify-asana-dispatch.mjs` passed again for scheduling → route creation → reorder/reassign → lock → package release, physical-return/history states and permission guards. TypeScript and production build passed.

Raw results: `docs/research/asana-scheduling-verification.json` and `docs/research/asana-dispatch-verification.json`.

## Implementation
- `src/workspace/Scheduling.tsx`: project views, scope/date projections, period summary, calendar and table.
- `src/workspace/ScheduleControls.tsx`: date navigation/search/filter/sort.
- `src/workspace/SlotCapacityDialog.tsx`: inspector, open/close and capacity editing.
- `src/workspace/SlotCapacityMeter.tsx`: shared stop/load indicators.
- `src/workspace/slotCapacity.ts`: labels, WIB date/cutoff/availability projections and form validation.
- `src/workspace/scheduling.css`: scoped calendar/table/form styling.
- `src/workspace/Workspace.tsx`: existing order-detail integration.
- `src/prototype.ts`: shared read-only reservation projection; no new mutation command or schema.
