# SidebarNavigation specification

## Overview
- Target `src/workspace/SidebarNavigation.tsx` and `src/workspace/sidebar-navigation.css`.
- Reference `docs/design-references/kravio-dashboard.vercel.app/groups-expanded-1440.png`, `submenu-hover-1440.png`, `overlay-768.png`.
- Model: independent click-to-expand groups, click-to-navigate links, hover cosmetic effects. No scroll-driven switching.
- Adapt interactions only; LaundryMoe's dark palette, labels, module icons, permissions and primary navigation remain.

## API
Export `SidebarEntry` type: `{id:string; label:string; icon:typeof Package; group:string}` (extra permission property from parent is structurally compatible).
Default export props `{menus:SidebarEntry[]; currentPage:string; queue:'all'|'mine'|'attention'; attentionCount:number; onDashboard:(queue:'all'|'mine'|'attention')=>void; onNavigate:(id:string)=>void}`.
Only render entries passed by parent; permission filtering is already done.

## DOM
`nav[aria-label="Navigasi workspace"] > .ws-primary-nav > three buttons.ws-nav-link`.
Then one `.ws-sidebar-group` per distinct menus.group, with a button `.ws-sidebar-group-toggle`, label/chevron, and a grid `.ws-sidebar-submenu[data-open]` containing overflow-hidden wrapper, a list of buttons `.ws-sidebar-subitem` with icons and label spans.
Use unique IDs, aria-controls and aria-expanded on group controls, aria-current=page on active links.

## Exact reference computed motion
- Submenu wrapper display grid, closed grid-template-rows 0fr, opacity 0, margin-top 0; open 1fr, opacity 1, margin-top 2px.
- Transition grid-template-rows, opacity, margin: 300ms cubic-bezier(.16,1,.3,1).
- Inner wrapper overflow hidden and min-height 0; closed descendants must be inert/tabindex=-1 during exit.
- Independent expansion: opening Agents & Teams does not close Tickets.
- Chevron rotation differs by 180deg between states, transform 300ms cubic-bezier(.16,1,.3,1).
- Main links background/color/border/shadow transition 150ms cubic-bezier(.4,0,.2,1).
- Icon scales 1 → 1.1 on hover/focus, transform 200ms cubic-bezier(0,0,.2,1).
- Subitem label padding-left 0 → 6px on hover/focus, 200ms cubic-bezier(.4,0,.2,1); active retains 6px indentation.
- Reference light hover rgba(255,255,255,.7); ADAPT to dark sidebar #ffffff0f / existing #49484b active, text #e3e1e4 / #fff.
- Reference curved tree branches at left 18px and 4px dot marker at left23px; implement CSS border curve/dot with dark-theme muted border #66636b.

## Layout / responsive
- Reference parent rows 32px, child rows 28px, icon16px, text13px/12px, child gap2px; use LaundryMoe 32px minimum desktop rows and 44px below1024px or pointer:coarse.
- Keep labels from wrapping/jumping during sidebar width animation; no duplicate navigation trees needed.
- Scope CSS under `.ws-fidelity` so field/customer UI is unaffected.
- Explicit prefers-reduced-motion:reduce sets all introduced transitions to none.

## State/content
- Primary labels verbatim: Beranda tim; Tugas saya; Butuh perhatian (count must not alter accessible label).
- Primary active state uses currentPage==='dashboard' plus queue.
- Group labels: PEKERJAAN→Operasional; JEMPUT & ANTAR→Jemput & antar; LAYANAN & KEUANGAN→Layanan & keuangan; PENGGUNA & AKSES→Pengguna & akses; PENGATURAN→Pengaturan; LAPORAN & SISTEM→Laporan & sistem.
- Default PEKERJAAN expanded. Active page's group opens on navigation, but user may manually collapse it afterward. Preserve other groups' state across page changes.
- All child labels/icons from props, no fixed permission or role assumptions.

## Assets
Existing lucide-react icons (LayoutDashboard, ListChecks, Bell, ChevronDown, module icons from props). CSS tree connectors; no downloaded binary assets.

## Verification
`npx tsc --noEmit` before completion. Parent handles sidebar shell/overlay/focus. Do not edit Workspace.tsx or shell CSS.
