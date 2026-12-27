# Asana-inspired internal workspace + dynamic RBAC

Approved scope: browser prototype; existing React/Vite architecture. User may have many active roles, each bound to one/many explicit branches. Worker may perform own QC with both permissions. Role names never authorize. 31 logical modules / 7 permission groups / 9 architecture domains, defined in src/access/catalog.ts. No generic CRUD of finalized financial records or direct paid override.

## Authorization
- `access:{version,users,roles,assignments}` persists in existing aggregate without removing legacy orders/staff/customer state. Legacy staff hints migrate once. Built-in Owner/System become real users/assignments; role toolbar becomes account preview, not privilege selector. Role strings remain deprecated compatibility labels only.
- Evaluate each active assignment with matching user and requested branch before unioning permissions. `'*'` explicit all-branch grant; organization/global mutation only explicit wildcard scope. 'all' UI is authorized aggregation per concrete branch, never wildcard access by itself.
- User active, role active, grant active are mandatory. Grant/create-role/update-role cannot exceed grantor permissions/scope; validate permission IDs and dependency closure. Branch-scoped role editors cannot globally alter role definitions. Protect last active access administrator from accidental lockout.
- Every command rechecks latest access at execution. Role/grant changes invalidate menus, forms, filters, exports and QR; audit actor identity is active user rather than selected legacy role. Assignment and physical custody constraints remain even with many permissions.
- UI requires module.read; action dependencies auto-added visibly. Contextual operational eligibility is allowed without financial nominal data. Detail rendering must separately gate financial,address/evidence/support/audit sections. No claim that localStorage is a security boundary; backend must enforce same contracts.
- Default deny; additive grants within matching branch; no explicit deny/role inheritance in this version. No access from arbitrary actor strings, frontend route, or role name.

## Process commands
- intake.receive/resolve,inspection.finalize,production.start/complete,qc.inspect/rework/approve_rework,packing.confirm/updatedstorage.
- scheduling.delivery/pickup,dispatch.create/update/lock/cancel,visits.execute/fail assignment-scoped,physical handover.release/return/branch,labels.print/reprint.
- Preserve immutable invoice/readiness24h/payment authority,positive counts/capacity,QC per attempt,payment verified before dispatch/handover,failed-return receipt prior reschedule,route history.
- If grants revoked with active work, retain assignment/history and show attention/fallback/reassignment opportunities; don't silently grant,delete tasks or rewrite custody.

## UX
- Internal shell Asana: darkcharcoal sidebar,whitepage/header,project-style title with red square icon,underlinedtabs,toolbar,softgray status columns,whitecompactcards. Brand LaundryMoe/Inter local. Driver retains customer-matched max520px mobile shell.
- User selects own identity in demo toolbar,branch only allowed,mobile/laptop work modes independent of role name. Navigation based on permission. Dashboard personal/team/attention and no unauthorized financial totals.
- Operational filter quick pills (all/mine/attention),contextual detailed popover (status,service,assignee,date,method/payment where allowed),activechips,clear/count,board/list tabs. Store filters only per user/branch/view or local state; stale filters reset when access changes.
- RBAC Users,Roles,Assignments,EffectiveAccess. Users table search/status/role/branch; editor scoped role rows; permission tree groups+search+dependencies+preview; compare matrix optional secondary. Scope '*' explicit. Read-only safe rendering when mutation permission missing. User work impact banner with actual tasks and eligible alternatives,not hypothetical warnings.

## Modular monolith seams
access/types+catalog+rbac pure service defines authorization; prototype acts application adapter/commands; UI imports adapter not direct policy-table writes. Record domain mapping and command ownership for eventual Laravel backend; frontend refactor is not a completed backend/microservices implementation. Policies/master sandbox remain labeled.
