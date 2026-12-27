<p align="center">
  <img src="docs/brand/Laundrymoe_Logo_Utama.svg" width="320" alt="LaundryMoe main logo">
</p>

<h1 align="center">LaundryMoe</h1>

<p align="center">
  <strong>From pickup booking to the final handover.</strong><br>
  Customer and operations apps for an Indonesian laundry MSME.
</p>

<p align="center">
  <a href="https://github.com/AthallaAnanda/swash/actions/workflows/ci.yml"><img src="https://github.com/AthallaAnanda/swash/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status on main"></a>
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-3178C6" alt="Frontend: React and TypeScript">
  <img src="https://img.shields.io/badge/Backend-Go-00ADD8" alt="Backend: Go">
  <img src="https://img.shields.io/badge/Database-PostgreSQL%20%2B%20PostGIS-4169E1" alt="Database: PostgreSQL and PostGIS">
</p>

<p align="center">
  <a href="#product-walkthrough">Screenshots</a> ·
  <a href="#run-locally">Quick start</a> ·
  <a href="#repository-guide">Repository guide</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a>
</p>

## Overview

LaundryMoe is an Indonesian laundry business in the micro, small, and medium enterprise (MSME) sector. An order can start with an estimated weight and pass through a courier, a branch operator, and a quality check before it is ready to return. The system tracks those handovers and turns the branch’s measured quantities into the customer’s final invoice.

| Who uses it | What they can do |
| --- | --- |
| Customers | Book a pickup, follow their order, pay the final invoice, and contact support. |
| Couriers | Follow assigned routes, confirm bag counts, and record proof of pickup or delivery. |
| Branch teams | Inspect incoming bags, issue invoices, manage production and quality checks, and track exceptions. |
| Managers | Assign branch access, manage pickup capacity, and review payments and refunds. |

## Product walkthrough

These screenshots come from the interactive prototype and show demo data. The application interface is in Indonesian.

### Public landing page

![LaundryMoe landing page introducing laundry services and pickup booking](docs/screenshots/landing.png)

The public site introduces LaundryMoe, explains how pickup works, and directs customers to the booking app.

### Customer onboarding and booking

<table>
  <tr>
    <th>Phone verification</th>
    <th>Pickup address</th>
    <th>Service selection</th>
  </tr>
  <tr>
    <td><img src="prototype/docs/design-references/onboarding-qa/07-code-entry-mobile.png" width="240" alt="Phone verification code entry"></td>
    <td><img src="prototype/docs/design-references/onboarding-qa/09-pickup-map-mobile.png" width="240" alt="Map and pin for the pickup address"></td>
    <td><img src="docs/screenshots/booking-services.png" width="240" alt="Laundry services and estimated quantities"></td>
  </tr>
  <tr>
    <th>Pickup slot</th>
    <th>Order review</th>
    <th>Rescheduling</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/booking-schedule.png" width="240" alt="Pickup date and time slot selection"></td>
    <td><img src="docs/screenshots/booking-review.png" width="240" alt="Booking summary before pickup confirmation"></td>
    <td><img src="prototype/docs/design-references/reschedule-qa/02-new-schedule.png" width="240" alt="Choosing a replacement pickup slot for an existing order"></td>
  </tr>
</table>

Customers verify their phone number, pin a pickup address, and check branch coverage. They can choose services and a time slot, review their estimate before confirming, and reschedule eligible pickups.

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

### Dispatch and branch handover

| Pickup capacity | Route dispatch |
| --- | --- |
| ![Weekly pickup slot and capacity calendar](prototype/docs/design-references/asana-scheduling/week-1440.png) | ![Dispatch route detail with assigned stops](prototype/docs/design-references/asana-dispatch/route-detail-1440.png) |

Branch teams manage how many pickups can be booked in each slot. Dispatchers group stops and assign couriers. The [handover screen](prototype/docs/design-references/driver-branch-handover/merged-workspace-1440.png) tracks the transfer of bags and packages between the courier and the branch.

### Branch intake and invoicing

![Branch inspection form with actual quantities, price breakdown, and fields for condition and evidence](prototype/docs/design-references/asana-intake/inspection-form-1440.png)

Staff receive bags, flag count discrepancies, and record the actual weight or item count for each service. Saving the inspection issues the final invoice and queues the work. Staff can print 80 mm thermal labels with QR codes that link incoming bags and outgoing packages to the branch order.

| Intake queue | Thermal label preview |
| --- | --- |
| ![Branch intake queue for receiving and inspecting bags](prototype/docs/design-references/asana-intake/merged-queue-1440.png) | ![Thermal label preview for a laundry order with a QR code](prototype/docs/design-references/workspace-qa/label-1440.png) |

### Production, quality control, and packing

![Production board with columns for queued, in progress, quality control, and rework](prototype/docs/design-references/asana-operations/after-production-board-1440.png)

The branch can manage laundry services in a board or list. Operators move work through washing, quality control, and packing, with a separate queue for rework. Once all services are packed, staff record the package count and storage location. Production can continue while the invoice is awaiting payment.

### Customer checkout and order completion

<table>
  <tr>
    <th>Final order details</th>
    <th>Demo checkout</th>
    <th>Completed order</th>
  </tr>
  <tr>
    <td><img src="prototype/docs/design-references/order-details-qa/04-finalized-promo.png" width="240" alt="Finalized order details with actual quantities and a discount"></td>
    <td><img src="docs/screenshots/payment-checkout.png" width="240" alt="Demo DOKU checkout with QRIS and virtual account payment options"></td>
    <td><img src="prototype/docs/design-references/tracking-qa/13-complete.png" width="240" alt="Order tracking after handover is complete"></td>
  </tr>
</table>

Customers can review the final amount, choose a payment method, and see when the order has been handed over. Demo checkout simulates payment without moving money.

### Branch payments, support, and claims

![Finance workspace with invoices grouped by payment status](prototype/docs/design-references/asana-finance/Pembayaran-1440.png)

Finance staff can review invoices, payment status, and reconciliation records. The demo simulates DOKU checkout with QRIS and virtual account methods. Reconciliation matches transaction references and amounts. Refund approval and refund execution are separate actions. If the delivery payment window expires, the customer can still pay and collect the order at the branch.

| Support inbox | Claim investigation | Refund queue |
| --- | --- | --- |
| ![Active support requests for branch follow-up](prototype/docs/design-references/asana-cases/support-active-1440.png) | ![Claim details for staff investigation](prototype/docs/design-references/asana-readability/after-claims-detail-1440.png) | ![Refund queue showing items awaiting action](prototype/docs/design-references/asana-cases/refund-queue-1440.png) |

The branch can respond to support requests, investigate claims, and track refunds through approval and execution.

### Staff access by branch

![Access assignments table with users, roles, branch scope, and effective status](prototype/docs/design-references/access-assignments/final-default-1440.png)

Branch managers can assign roles and review the permissions each person has in a given branch. Assignments control who can dispatch routes, inspect bags, progress production, or handle finance tasks. Couriers also need a route assignment to work on its stops.

| Branch coverage | Branch policies |
| --- | --- |
| ![Branch service coverage directory](prototype/docs/design-references/asana-settings/coverage-1440.png) | ![Workspace settings for operating policies](prototype/docs/design-references/asana-settings/policies-1440.png) |

The settings screens show how teams can review which areas a branch serves and the operating policies that affect bookings, deliveries, and claims.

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
