# LaundryMoe

LaundryMoe is an Indonesian laundry business in the micro, small, and medium enterprise (MSME) sector. This project gives customers, branch staff, and couriers a shared view of each order, from booking a pickup to returning the finished laundry.

A laundry order crosses several hands, and its final price often depends on the weight or item count confirmed at the branch. LaundryMoe connects those steps in one workflow so customers can see what they owe and where their order is, while the branch can track who has the bags, what needs attention, and when an order is ready to hand over.

## Single branch pilot

LaundryMoe is preparing to pilot the system at **one branch**. The pilot will validate the full order journey with one operating team before any decision to expand. The priorities are to confirm that staff can resolve discrepancies between courier and branch bag counts, customers can pay the invoice issued after inspection, and the branch can trace each handover through delivery or collection.

The [pilot rollout and acceptance checklist](docs/operations/UAT_AND_PILOT_ROLLOUT.md) covers branch setup, payment verification, staff training, and the scenarios to rehearse before launch.

## Product walkthrough

These screenshots come from the interactive prototype and show demo data. The application interface is in Indonesian.

### Customer app and courier tasks

<table>
  <tr>
    <th>Customer home</th>
    <th>Order tracking</th>
    <th>Courier pickup</th>
  </tr>
  <tr>
    <td><img src="prototype/docs/design-references/home-qa/07-customer-mobile.png" width="250" alt="Customer home with laundry services, active order, and pickup booking"></td>
    <td><img src="prototype/docs/design-references/tracking-qa/03-journey-mobile.png" width="250" alt="Order timeline showing pickup, inspection, invoicing, washing, and delivery milestones"></td>
    <td><img src="prototype/docs/design-references/workspace-qa/driver-pickup-active-390.png" width="250" alt="Courier pickup form with contact details, bag count, and handover evidence"></td>
  </tr>
</table>

- **Book a pickup.** Customers choose laundry services, a serviceable address, and an available pickup slot. They can add handover instructions and see an estimate before submitting.
- **Track and pay.** The order timeline shows milestones from collection through washing, packing, and return. Customers can review the final invoice, open checkout, or raise a support request or claim.
- **Run pickup and delivery routes.** Dispatchers schedule and assign routes. Couriers record bag counts, recipient details, and proof at handover. If delivery fails, the branch records the package return before scheduling another attempt.

### Branch intake and invoicing

![Branch inspection form with actual quantities, price breakdown, and fields for condition and evidence](prototype/docs/design-references/asana-intake/inspection-form-1440.png)

Staff receive bags, flag count discrepancies, and record the actual weight or item count for each service. Saving the inspection issues the final invoice and queues the work. Staff can print 80 mm thermal labels with QR codes that link incoming bags and outgoing packages to the branch order.

### Production, quality control, and packing

![Production board with columns for queued, in progress, quality control, and rework](prototype/docs/design-references/asana-operations/after-production-board-1440.png)

The branch can manage laundry services in a board or list. Operators move work through washing, quality control, and packing, with a separate queue for rework. Once all services are packed, staff record the package count and storage location. Production can continue while the invoice is awaiting payment.

### Payments and exception handling

![Finance workspace with invoices grouped by payment status](prototype/docs/design-references/asana-finance/Pembayaran-1440.png)

Finance staff can review invoices, payment status, and reconciliation records. The demo simulates DOKU checkout with QRIS and virtual account methods. Reconciliation matches transaction references and amounts. Refund approval and refund execution are separate actions. If the delivery payment window expires, the customer can still pay and collect the order at the branch.

### Staff access by branch

![Access assignments table with users, roles, branch scope, and effective status](prototype/docs/design-references/access-assignments/final-default-1440.png)

Branch managers can assign roles and review the permissions each person has in a given branch. Assignments control who can dispatch routes, inspect bags, progress production, or handle finance tasks. Couriers also need a route assignment to work on its stops.

## Run locally

Use Node.js 22 and pnpm. From the repository root, install dependencies and run each app you want to use in its own terminal.

```bash
pnpm install --frozen-lockfile
pnpm dev:landing
pnpm dev:customer
pnpm dev:staff
```

| App | Local URL | Purpose |
| --- | --- | --- |
| Landing site | http://localhost:5173 | Introduces LaundryMoe and its services |
| Customer PWA | http://localhost:5174 | Booking, tracking, invoices, and support |
| Staff PWA | http://localhost:5175 | Branch operations, administration, and courier tasks |

Local demo mode uses browser data and simulated payments. To use the Go API, set `VITE_API_MODE=live` and `VITE_DEMO=0` using [.env.example](.env.example) as a guide. The customer and staff development servers proxy API requests to port 8080 by default. Keep payment and storage credentials in the backend environment.

```bash
pnpm build
pnpm test
pnpm validate:contracts
```

The web build produces `dist/landing`, `dist/customer`, and `dist/staff`.

## Repository guide

| Path | Contents |
| --- | --- |
| [apps/](apps/) | Landing site, React and TypeScript PWAs, and the Go backend |
| [packages/](packages/) | Shared UI, domain logic, typed API client, and fixtures |
| [api/](api/) | OpenAPI contracts |
| [deploy/](deploy/) | Docker Compose, Caddy, backup scripts, and restore drills |
| [prototype/](prototype/) | Standalone interactive prototype and screenshot archive |

The Go backend uses PostgreSQL and PostGIS. See the [architecture](docs/ARCHITECTURE.md), [branch operations guide](docs/Operations_Workspace.md), [staff access guide](docs/RBAC_Workspace.md), and [payment integration guide](docs/api/PAYMENTS.md) for implementation and operating details.
