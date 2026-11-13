# LaundryMoe internal assembly

1. Existing prototype role toolbar remains the demo entry.
2. Internal shell: 252px navigation / header / scrollable workspace; tablet drawer. Owner and system use the same visual foundation with existing business panels.
3. Dashboard: greeting, four neutral metrics, attention queue, shortcuts.
4. Coordination board/list: one card per order across pickup, intake, care, ready, delivery, completed. Search, attention filter, clear next-role action; clicking opens an order detail drawer.
5. Production board/list: one card per service job. Antrean → Dikerjakan → QC → Dikemas; Perlu diperbaiki is a separate queue. No wash/dry/iron substeps. Details and action dialogs are click-driven.
6. Order details: customer/destination, pricing/payment, container identity/custody, jobs, physical handoffs, audit, thermal ticket preview.
7. Driver: separate max-520px mobile shell, route task cards, task detail and account; fixed two-item bottom navigation.
8. Print: isolated 80mm printable ticket surface, not the application layout. QR opens a branch-scoped internal order lookup.

All state changes use shared commands. Payment/customer projection are independent of presentation. No generic manually created project-management tasks.
